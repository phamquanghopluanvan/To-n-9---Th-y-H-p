import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  Check,
  X,
  Heart,
  Flame,
  Trophy,
  Clock,
  RotateCcw,
  Volume2,
  VolumeX,
  Scale,
} from 'lucide-react';
import { MathView } from '../MathView';
import { gameSound } from './soundEngine';
import { buildTrueFalsePool, GameTopicId, getScopeDisplayInfo, TrueFalseCardItem } from './gameDataBuilder';

interface TrueFalseRushGameProps {
  topicId: GameTopicId;
  lessonId?: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToHub: () => void;
  onFinishScore: (stats: { score: number; maxCombo: number; accuracy: number; modeLabel: string }) => void;
}

type Phase = 'READY' | 'PLAYING' | 'GAME_OVER';

const CARD_SECONDS = 14;

export const TrueFalseRushGame: React.FC<TrueFalseRushGameProps> = ({
  topicId,
  lessonId,
  muted,
  onToggleMute,
  onBackToHub,
  onFinishScore,
}) => {
  const topicMeta = useMemo(() => getScopeDisplayInfo(topicId, lessonId), [topicId, lessonId]);

  const [phase, setPhase] = useState<Phase>('READY');
  const [pool, setPool] = useState<TrueFalseCardItem[]>(() => buildTrueFalsePool(topicId, lessonId));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(CARD_SECONDS);
  const [verdict, setVerdict] = useState<{ ok: boolean; userChoice: boolean | null } | null>(null);

  const currentCard = pool[index % pool.length];
  const totalRounds = Math.min(18, pool.length);

  const startGame = useCallback(() => {
    gameSound.playClick();
    setPool(buildTrueFalsePool(topicId, lessonId));
    setIndex(0);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setLives(3);
    setCorrectCount(0);
    setAnsweredCount(0);
    setTimeLeft(CARD_SECONDS);
    setVerdict(null);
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
        modeLabel: `Đúng/Sai · ${topicMeta.shortLabel}`,
      });
    },
    [onFinishScore, topicMeta.shortLabel]
  );

  const nextCard = useCallback(
    (nextLives: number, nextScore: number, nextMaxCombo: number, nextCorrect: number, nextAnswered: number) => {
      if (nextLives <= 0 || nextAnswered >= totalRounds) {
        finishGame(nextScore, nextMaxCombo, nextCorrect, nextAnswered);
        return;
      }
      setIndex((i) => i + 1);
      setVerdict(null);
      setTimeLeft(CARD_SECONDS);
    },
    [finishGame, totalRounds]
  );

  const handleJudge = useCallback(
    (choice: boolean) => {
      if (phase !== 'PLAYING' || verdict !== null || !currentCard) return;

      const ok = choice === currentCard.isTrue;
      setVerdict({ ok, userChoice: choice });
      const nextAnswered = answeredCount + 1;
      setAnsweredCount(nextAnswered);

      if (ok) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const gained = 80 + (nextCombo - 1) * 20 + Math.round(timeLeft * 5);
        const nextScore = score + gained;
        const nextCorrect = correctCount + 1;

        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);
        setCorrectCount(nextCorrect);
        gameSound.playHit(nextCombo);

        window.setTimeout(() => {
          nextCard(lives, nextScore, nextMaxCombo, nextCorrect, nextAnswered);
        }, 1150);
      } else {
        const nextLives = lives - 1;
        setCombo(0);
        setLives(nextLives);
        gameSound.playMiss();

        window.setTimeout(() => {
          nextCard(nextLives, score, maxCombo, correctCount, nextAnswered);
        }, 1600);
      }
    },
    [phase, verdict, currentCard, answeredCount, combo, maxCombo, timeLeft, score, correctCount, lives, nextCard]
  );

  // Countdown
  useEffect(() => {
    if (phase !== 'PLAYING' || verdict !== null) return;
    if (timeLeft <= 0) {
      const nextLives = lives - 1;
      const nextAnswered = answeredCount + 1;
      setVerdict({ ok: false, userChoice: null });
      setCombo(0);
      setLives(nextLives);
      setAnsweredCount(nextAnswered);
      gameSound.playMiss();
      const t = window.setTimeout(() => {
        nextCard(nextLives, score, maxCombo, correctCount, nextAnswered);
      }, 1500);
      return () => window.clearTimeout(t);
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, +(prev - 0.1).toFixed(1)));
    }, 100);
    return () => window.clearInterval(timer);
  }, [phase, verdict, timeLeft, lives, answeredCount, score, maxCombo, correctCount, nextCard]);

  // Keyboard shortcuts: Left / D for True, Right / S for False
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'd') handleJudge(true);
      if (k === 'arrowright' || k === 's') handleJudge(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, handleJudge]);

  const timePct = Math.min(100, (timeLeft / CARD_SECONDS) * 100);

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
            <div className="text-sm font-bold text-white truncate">Thử Thách Đúng – Sai Thần Tốc</div>
            <div className="text-[11px] text-slate-400 truncate">{topicMeta.label}</div>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="flex items-center gap-4 text-xs sm:text-sm font-bold tabular-nums">
            <span className="text-amber-400 flex items-center gap-1">
              <Trophy className="w-4 h-4" />
              {score}
            </span>
            <span className="text-orange-400 flex items-center gap-1">
              <Flame className="w-4 h-4" />
              x{Math.max(1, combo)}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: 3 }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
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

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {phase === 'READY' && (
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Scale className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-indigo-300">{topicMeta.label}</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Đúng – Sai Thần Tốc
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Phán đoán nhanh tính Đúng hay Sai của {totalRounds} mệnh đề Toán 9. Luyện phản xạ cực chuẩn cho dạng đề trắc nghiệm Đúng/Sai!
              </p>
            </div>
            <div className="text-xs text-slate-400 bg-slate-950/70 rounded-xl py-2.5 px-4 border border-slate-800">
              Phím tắt: <strong className="text-emerald-300">← hoặc D</strong> (Đúng) ·{' '}
              <strong className="text-rose-300">→ hoặc S</strong> (Sai)
            </div>
            <button
              type="button"
              onClick={startGame}
              className="w-full py-3.5 px-6 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-extrabold text-sm transition cursor-pointer shadow-lg"
            >
              Vào thử thách ngay
            </button>
          </div>
        )}

        {phase === 'PLAYING' && currentCard && (
          <div className="max-w-2xl w-full space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300 tabular-nums">
                <span>
                  Mệnh đề {answeredCount + (verdict === null ? 1 : 0)}/{totalRounds} · {currentCard.chapterLabel}
                </span>
                <span className={`font-bold flex items-center gap-1 ${timeLeft <= 4 ? 'text-rose-400' : 'text-indigo-300'}`}>
                  <Clock className="w-3.5 h-3.5" />
                  {Math.ceil(timeLeft)}s
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${
                    timeLeft <= 4 ? 'bg-rose-500' : timeLeft <= 8 ? 'bg-amber-400' : 'bg-indigo-400'
                  }`}
                  style={{ width: `${timePct}%` }}
                />
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
              {currentCard.context && (
                <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <div className="text-[11px] font-semibold text-slate-400 mb-1">Dữ kiện bài toán:</div>
                  <MathView text={currentCard.context} />
                </div>
              )}

              <div className="py-3 text-center text-base sm:text-xl font-bold text-white leading-relaxed">
                <MathView text={currentCard.statement} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  disabled={verdict !== null}
                  onClick={() => handleJudge(true)}
                  className={`py-4 px-5 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 transition cursor-pointer ${
                    verdict !== null
                      ? currentCard.isTrue
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : verdict.userChoice === true
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-slate-900 border-slate-800 text-slate-600'
                      : 'bg-emerald-600/20 hover:bg-emerald-500/30 border-emerald-500/70 text-emerald-200 active:scale-[0.98]'
                  }`}
                >
                  <Check className="w-5 h-5" />
                  <span>ĐÚNG</span>
                </button>
                <button
                  type="button"
                  disabled={verdict !== null}
                  onClick={() => handleJudge(false)}
                  className={`py-4 px-5 rounded-2xl border-2 font-extrabold text-base sm:text-lg flex items-center justify-center gap-2 transition cursor-pointer ${
                    verdict !== null
                      ? !currentCard.isTrue
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : verdict.userChoice === false
                        ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                        : 'bg-slate-900 border-slate-800 text-slate-600'
                      : 'bg-rose-600/20 hover:bg-rose-500/30 border-rose-500/70 text-rose-200 active:scale-[0.98]'
                  }`}
                >
                  <X className="w-5 h-5" />
                  <span>SAI</span>
                </button>
              </div>

              {verdict && (
                <div
                  className={`p-4 rounded-2xl border text-xs sm:text-sm ${
                    verdict.ok
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100'
                      : 'bg-rose-950/60 border-rose-500/40 text-rose-100'
                  }`}
                >
                  <div className="font-bold mb-1">
                    {verdict.ok
                      ? 'Chính xác!'
                      : `Chưa đúng — Đáp án là ${currentCard.isTrue ? 'ĐÚNG' : 'SAI'}`}
                  </div>
                  <MathView text={currentCard.explanation} />
                </div>
              )}
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-7 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-indigo-300">{topicMeta.label}</p>
              <h2 className="text-2xl font-extrabold mt-1">Kết quả thử thách Đúng – Sai</h2>
            </div>
            <div className="grid grid-cols-3 gap-3 bg-slate-950/70 rounded-2xl p-4 border border-slate-800 tabular-nums">
              <div>
                <div className="text-2xl font-black text-amber-400">{score}</div>
                <div className="text-xs text-slate-400">Điểm số</div>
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
                <div className="text-xs text-slate-400">Chuỗi dài nhất</div>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={startGame}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white font-bold text-sm transition cursor-pointer"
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
                <span>Kho trò chơi</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
