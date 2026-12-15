import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Zap,
  Heart,
  Flame,
  Clock,
  RotateCcw,
  ArrowLeft,
  Volume2,
  VolumeX,
  SkipForward,
  Divide,
  Trophy,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { MathView } from '../MathView';
import { gameSound } from './soundEngine';
import { buildSpeedQuizPool, GameTopicId, getScopeDisplayInfo, SpeedQuizItem } from './gameDataBuilder';

interface SpeedQuizGameProps {
  topicId: GameTopicId;
  lessonId?: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToHub: () => void;
  onFinishScore: (stats: { score: number; maxCombo: number; accuracy: number; modeLabel: string }) => void;
}

type Phase = 'READY' | 'PLAYING' | 'GAME_OVER';

const QUESTION_SECONDS = 22;

export const SpeedQuizGame: React.FC<SpeedQuizGameProps> = ({
  topicId,
  lessonId,
  muted,
  onToggleMute,
  onBackToHub,
  onFinishScore,
}) => {
  const topicMeta = useMemo(() => getScopeDisplayInfo(topicId, lessonId), [topicId, lessonId]);

  const [phase, setPhase] = useState<Phase>('READY');
  const [pool, setPool] = useState<SpeedQuizItem[]>(() => buildSpeedQuizPool(topicId, lessonId));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);

  // Per-question interaction
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [usedFifty, setUsedFifty] = useState(false);
  const [usedTimeBoost, setUsedTimeBoost] = useState(false);
  const [usedSkip, setUsedSkip] = useState(false);

  const currentQuestion = pool[index % pool.length];

  const startGame = useCallback(() => {
    gameSound.playClick();
    const freshPool = buildSpeedQuizPool(topicId, lessonId);
    setPool(freshPool);
    setIndex(0);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setLives(3);
    setCorrectCount(0);
    setAnsweredCount(0);
    setTimeLeft(QUESTION_SECONDS);
    setSelectedIdx(null);
    setEliminated([]);
    setUsedFifty(false);
    setUsedTimeBoost(false);
    setUsedSkip(false);
    setPhase('PLAYING');
  }, [topicId, lessonId]);

  const finishGame = useCallback(
    (finalScore: number, finalMaxCombo: number, finalCorrect: number, finalAnswered: number) => {
      setPhase('GAME_OVER');
      gameSound.playVictory();
      const acc = finalAnswered > 0 ? Math.round((finalCorrect / finalAnswered) * 100) : 0;
      onFinishScore({
        score: finalScore,
        maxCombo: finalMaxCombo,
        accuracy: acc,
        modeLabel: `Phản xạ · ${topicMeta.shortLabel}`,
      });
    },
    [onFinishScore, topicMeta.shortLabel]
  );

  const advanceQuestion = useCallback(
    (nextLives: number, nextScore: number, nextMaxCombo: number, nextCorrect: number, nextAnswered: number) => {
      if (nextLives <= 0 || nextAnswered >= Math.min(15, pool.length)) {
        finishGame(nextScore, nextMaxCombo, nextCorrect, nextAnswered);
        return;
      }
      setIndex((i) => i + 1);
      setSelectedIdx(null);
      setEliminated([]);
      setTimeLeft(QUESTION_SECONDS);
    },
    [finishGame, pool.length]
  );

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (phase !== 'PLAYING' || selectedIdx !== null || eliminated.includes(optIdx)) return;
      setSelectedIdx(optIdx);

      const isRight = optIdx === currentQuestion.correctIndex;
      const nextAnswered = answeredCount + 1;
      setAnsweredCount(nextAnswered);

      if (isRight) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const speedBonus = Math.round(timeLeft * 4);
        const gained = 100 + (nextCombo - 1) * 25 + speedBonus;
        const nextScore = score + gained;
        const nextCorrect = correctCount + 1;

        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);
        setCorrectCount(nextCorrect);
        gameSound.playHit(nextCombo);

        window.setTimeout(() => {
          advanceQuestion(lives, nextScore, nextMaxCombo, nextCorrect, nextAnswered);
        }, 1250);
      } else {
        const nextLives = lives - 1;
        setCombo(0);
        setLives(nextLives);
        gameSound.playMiss();

        window.setTimeout(() => {
          advanceQuestion(nextLives, score, maxCombo, correctCount, nextAnswered);
        }, 1650);
      }
    },
    [
      phase,
      selectedIdx,
      eliminated,
      currentQuestion,
      answeredCount,
      combo,
      maxCombo,
      timeLeft,
      score,
      correctCount,
      lives,
      advanceQuestion,
    ]
  );

  // Per-question countdown timer
  useEffect(() => {
    if (phase !== 'PLAYING' || selectedIdx !== null) return;
    if (timeLeft <= 0) {
      // Timeout counts as miss
      const nextLives = lives - 1;
      const nextAnswered = answeredCount + 1;
      setSelectedIdx(-1);
      setCombo(0);
      setLives(nextLives);
      setAnsweredCount(nextAnswered);
      gameSound.playMiss();
      const t = window.setTimeout(() => {
        advanceQuestion(nextLives, score, maxCombo, correctCount, nextAnswered);
      }, 1500);
      return () => window.clearTimeout(t);
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, +(prev - 0.1).toFixed(1)));
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, selectedIdx, timeLeft, lives, answeredCount, score, maxCombo, correctCount, advanceQuestion]);

  // Keyboard shortcuts 1,2,3,4
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        handleSelectOption(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleSelectOption]);

  const handleFiftyFifty = () => {
    if (usedFifty || selectedIdx !== null || phase !== 'PLAYING') return;
    gameSound.playClick();
    const wrongs = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    const toRemove = wrongs.sort(() => Math.random() - 0.5).slice(0, 2);
    setEliminated(toRemove);
    setUsedFifty(true);
  };

  const handleTimeBoost = () => {
    if (usedTimeBoost || selectedIdx !== null || phase !== 'PLAYING') return;
    gameSound.playClick();
    setTimeLeft((prev) => Math.min(QUESTION_SECONDS + 10, prev + 10));
    setUsedTimeBoost(true);
  };

  const handleSkip = () => {
    if (usedSkip || selectedIdx !== null || phase !== 'PLAYING') return;
    gameSound.playClick();
    setUsedSkip(true);
    setIndex((i) => i + 1);
    setEliminated([]);
    setTimeLeft(QUESTION_SECONDS);
  };

  const totalRounds = Math.min(15, pool.length);
  const timePct = Math.min(100, (timeLeft / QUESTION_SECONDS) * 100);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Top HUD */}
      <header className="px-4 sm:px-6 py-3 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kho trò chơi</span>
          </button>
          <div className="min-w-0 hidden sm:block">
            <div className="text-sm font-bold text-white truncate">Đấu Trường Phản Xạ</div>
            <div className="text-[11px] text-slate-400 truncate">{topicMeta.label}</div>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="flex items-center gap-4 text-xs sm:text-sm font-bold tabular-nums">
            <div className="flex items-center gap-1 text-amber-400">
              <Trophy className="w-4 h-4" />
              <span>{score}</span>
            </div>
            <div className="flex items-center gap-1 text-orange-400">
              <Flame className="w-4 h-4" />
              <span>x{Math.max(1, combo)}</span>
            </div>
            <div className="flex items-center gap-1">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 transition ${
                    idx < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
          aria-label="Bật tắt âm thanh"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </header>

      {/* Main Stage */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {phase === 'READY' && (
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Zap className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-amber-400">{topicMeta.label}</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Đấu Trường Phản Xạ Toán 9
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Trả lời nhanh tối đa {totalRounds} câu trắc nghiệm chuẩn kiến thức Toán 9. Trả lời càng nhanh và giữ chuỗi đúng liên tiếp càng nhận nhiều điểm thưởng. Bạn có 3 quyền trợ giúp: 50:50, +10 giây và Đổi câu.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-xs bg-slate-950/70 rounded-2xl p-4 border border-slate-800 tabular-nums">
              <div>
                <div className="text-lg font-extrabold text-amber-400">{totalRounds} câu</div>
                <div className="text-slate-400">Số vòng đấu</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-sky-400">{QUESTION_SECONDS} giây</div>
                <div className="text-slate-400">Mỗi câu hỏi</div>
              </div>
              <div>
                <div className="text-lg font-extrabold text-rose-400">3 tim</div>
                <div className="text-slate-400">Cơ hội sai</div>
              </div>
            </div>
            <button
              type="button"
              onClick={startGame}
              className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition cursor-pointer shadow-lg"
            >
              Bắt đầu thi đấu ngay
            </button>
          </div>
        )}

        {phase === 'PLAYING' && currentQuestion && (
          <div className="max-w-3xl w-full space-y-5">
            {/* Progress & Timer */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                <span>
                  Câu {answeredCount + (selectedIdx === null ? 1 : 0)}/{totalRounds} · {currentQuestion.chapterLabel}
                </span>
                <span className={`font-bold flex items-center gap-1 ${timeLeft <= 6 ? 'text-rose-400' : 'text-sky-300'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  {Math.ceil(timeLeft)}s
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    timeLeft <= 6 ? 'bg-rose-500' : timeLeft <= 12 ? 'bg-amber-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${timePct}%` }}
                />
              </div>
            </div>

            {/* Question Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
              <div className="text-base sm:text-lg font-semibold text-white leading-relaxed">
                <MathView text={currentQuestion.prompt} />
              </div>

              {/* 4 Answer Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, oIdx) => {
                  const isEliminated = eliminated.includes(oIdx);
                  const isChosen = selectedIdx === oIdx;
                  const isCorrect = oIdx === currentQuestion.correctIndex;
                  const revealed = selectedIdx !== null;

                  let style =
                    'bg-slate-800/80 border-slate-700 hover:border-sky-400 hover:bg-slate-800 text-slate-100';
                  if (isEliminated) {
                    style = 'bg-slate-900/40 border-slate-800/60 text-slate-600 opacity-35 cursor-not-allowed';
                  } else if (revealed) {
                    if (isCorrect) {
                      style = 'bg-emerald-500/20 border-emerald-400 text-emerald-100';
                    } else if (isChosen) {
                      style = 'bg-rose-500/20 border-rose-400 text-rose-100';
                    } else {
                      style = 'bg-slate-900/60 border-slate-800 text-slate-500';
                    }
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={revealed || isEliminated}
                      onClick={() => handleSelectOption(oIdx)}
                      className={`text-left p-4 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${style}`}
                    >
                      <span className="w-7 h-7 rounded-lg bg-slate-950/70 border border-white/10 flex items-center justify-center text-xs font-extrabold shrink-0">
                        {String.fromCharCode(65 + oIdx)}
                      </span>
                      <div className="text-sm sm:text-base leading-snug pt-0.5 flex-1">
                        <MathView text={opt} />
                      </div>
                      {revealed && isCorrect && (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      {revealed && isChosen && !isCorrect && (
                        <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Instant Explanation Banner */}
              {selectedIdx !== null && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs sm:text-sm ${
                    selectedIdx === currentQuestion.correctIndex
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100'
                      : 'bg-rose-950/60 border-rose-500/40 text-rose-100'
                  }`}
                >
                  <div className="font-bold mb-1">
                    {selectedIdx === currentQuestion.correctIndex
                      ? 'Chính xác!'
                      : selectedIdx === -1
                      ? 'Hết thời gian!'
                      : 'Chưa chính xác!'}
                  </div>
                  <MathView text={currentQuestion.explanation} />
                </div>
              )}

              {/* Lifelines Footer */}
              <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-slate-400">
                  Mẹo: Bấm phím 1, 2, 3, 4 để chọn đáp án siêu nhanh
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={usedFifty || selectedIdx !== null}
                    onClick={handleFiftyFifty}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-semibold text-amber-300 border border-slate-700 cursor-pointer"
                  >
                    <Divide className="w-3.5 h-3.5" />
                    <span>50:50</span>
                  </button>
                  <button
                    type="button"
                    disabled={usedTimeBoost || selectedIdx !== null}
                    onClick={handleTimeBoost}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-semibold text-sky-300 border border-slate-700 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>+10 giây</span>
                  </button>
                  <button
                    type="button"
                    disabled={usedSkip || selectedIdx !== null}
                    onClick={handleSkip}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-xs font-semibold text-emerald-300 border border-slate-700 cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    <span>Đổi câu</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-7 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-400">{topicMeta.label}</p>
              <h2 className="text-2xl font-extrabold mt-1">Hoàn thành vòng thi đấu!</h2>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-950/70 rounded-2xl p-4 border border-slate-800 tabular-nums">
              <div>
                <div className="text-2xl font-black text-amber-400">{score}</div>
                <div className="text-xs text-slate-400">Tổng điểm</div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-400">
                  {answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0}%
                </div>
                <div className="text-xs text-slate-400">
                  Đúng {correctCount}/{answeredCount}
                </div>
              </div>
              <div>
                <div className="text-2xl font-black text-orange-400">x{maxCombo}</div>
                <div className="text-xs text-slate-400">Chuỗi cao nhất</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={startGame}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại</span>
              </button>
              <button
                type="button"
                onClick={onBackToHub}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Chọn trò chơi khác</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
