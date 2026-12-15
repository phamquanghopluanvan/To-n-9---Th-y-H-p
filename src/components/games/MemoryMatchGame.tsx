import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Volume2,
  VolumeX,
  Trophy,
  Clock,
  Sparkles,
  Eye,
  Star,
} from 'lucide-react';
import { MathView } from '../MathView';
import { gameSound } from './soundEngine';
import { buildMemoryPairs, GameTopicId, getScopeDisplayInfo } from './gameDataBuilder';

interface MemoryMatchGameProps {
  topicId: GameTopicId;
  lessonId?: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToHub: () => void;
  onFinishScore: (stats: { score: number; maxCombo: number; accuracy: number; modeLabel: string }) => void;
}

interface CardTile {
  uid: string;
  pairId: string;
  side: 'concept' | 'formula';
  content: string;
  isRawMath: boolean;
  chapterLabel: string;
}

type Phase = 'READY' | 'PLAYING' | 'VICTORY';

export const MemoryMatchGame: React.FC<MemoryMatchGameProps> = ({
  topicId,
  lessonId,
  muted,
  onToggleMute,
  onBackToHub,
  onFinishScore,
}) => {
  const topicMeta = useMemo(() => getScopeDisplayInfo(topicId, lessonId), [topicId, lessonId]);

  const [phase, setPhase] = useState<Phase>('READY');
  const [pairCount, setPairCount] = useState<6 | 8>(6);
  const [cards, setCards] = useState<CardTile[]>([]);
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [peekUsed, setPeekUsed] = useState(false);

  const startGame = useCallback(
    (selectedPairs: 6 | 8 = pairCount) => {
      gameSound.playClick();
      const pairs = buildMemoryPairs(topicId, selectedPairs, lessonId);
      const deck: CardTile[] = [];
      pairs.forEach((p) => {
        deck.push({
          uid: `${p.id}-L`,
          pairId: p.id,
          side: 'concept',
          content: p.leftText,
          isRawMath: false,
          chapterLabel: p.chapterLabel,
        });
        deck.push({
          uid: `${p.id}-R`,
          pairId: p.id,
          side: 'formula',
          content: p.rightMath,
          isRawMath: p.rightIsRawMath,
          chapterLabel: p.chapterLabel,
        });
      });
      // Shuffle deck
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      setPairCount(selectedPairs);
      setCards(deck);
      setFlippedIds([]);
      setMatchedPairIds([]);
      setMoves(0);
      setCombo(0);
      setMaxCombo(0);
      setScore(0);
      setElapsedSec(0);
      setIsChecking(false);
      setPeeking(false);
      setPeekUsed(false);
      setPhase('PLAYING');
    },
    [pairCount, topicId, lessonId]
  );

  // Elapsed timer
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  const handleCardClick = (tile: CardTile) => {
    if (phase !== 'PLAYING' || isChecking || peeking) return;
    if (matchedPairIds.includes(tile.pairId) || flippedIds.includes(tile.uid)) return;

    gameSound.playFlip();
    const nextFlipped = [...flippedIds, tile.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setIsChecking(true);
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      const first = cards.find((c) => c.uid === nextFlipped[0]);
      const second = cards.find((c) => c.uid === nextFlipped[1]);

      if (first && second && first.pairId === second.pairId) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const gained = 150 + (nextCombo - 1) * 50;
        const nextScore = score + gained;
        const nextMatched = [...matchedPairIds, first.pairId];

        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setScore(nextScore);

        window.setTimeout(() => {
          gameSound.playHit(nextCombo);
          setMatchedPairIds(nextMatched);
          setFlippedIds([]);
          setIsChecking(false);

          if (nextMatched.length === cards.length / 2) {
            const timeBonus = Math.max(0, 300 - elapsedSec * 3);
            const finalScore = nextScore + timeBonus;
            const acc = Math.min(100, Math.round(((cards.length / 2) / nextMoves) * 100));
            setScore(finalScore);
            setPhase('VICTORY');
            gameSound.playVictory();
            onFinishScore({
              score: finalScore,
              maxCombo: nextMaxCombo,
              accuracy: acc,
              modeLabel: `Ghép cặp · ${topicMeta.shortLabel}`,
            });
          }
        }, 380);
      } else {
        setCombo(0);
        window.setTimeout(() => {
          gameSound.playMiss();
          setFlippedIds([]);
          setIsChecking(false);
        }, 900);
      }
    }
  };

  const handlePeek = () => {
    if (peekUsed || isChecking || phase !== 'PLAYING') return;
    gameSound.playClick();
    setPeekUsed(true);
    setPeeking(true);
    window.setTimeout(() => {
      setPeeking(false);
    }, 2200);
  };

  const stars =
    moves <= pairCount + 3 ? 3 : moves <= pairCount * 2 ? 2 : 1;

  return (
    <div className="min-h-screen bg-emerald-950 text-white flex flex-col">
      {/* Top HUD */}
      <header className="px-4 sm:px-6 py-3 bg-emerald-950/95 border-b border-emerald-800/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToHub}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-emerald-100 text-xs font-semibold transition cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kho trò chơi</span>
          </button>
          <div className="min-w-0 hidden sm:block">
            <div className="text-sm font-bold text-white truncate">Ghép Cặp Công Thức &amp; Kiến Thức</div>
            <div className="text-[11px] text-emerald-300/80 truncate">{topicMeta.label}</div>
          </div>
        </div>

        {phase === 'PLAYING' && (
          <div className="flex items-center gap-4 text-xs sm:text-sm font-bold tabular-nums">
            <span className="text-amber-300 flex items-center gap-1">
              <Trophy className="w-4 h-4" />
              {score}
            </span>
            <span className="text-emerald-200">
              Cặp: {matchedPairIds.length}/{pairCount}
            </span>
            <span className="text-emerald-300/90 hidden sm:inline">Lượt: {moves}</span>
            <span className="text-sky-300 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {elapsedSec}s
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {phase === 'PLAYING' && (
            <button
              type="button"
              disabled={peekUsed || isChecking}
              onClick={handlePeek}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 disabled:opacity-35 text-amber-200 border border-amber-400/30 text-xs font-semibold transition cursor-pointer"
              title="Mở tất cả thẻ trong 2 giây"
            >
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Soi thẻ (1 lần)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-emerald-200 transition cursor-pointer"
            aria-label="Bật tắt âm thanh"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Felt Board */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        {phase === 'READY' && (
          <div className="max-w-xl w-full bg-slate-900/90 border border-emerald-800/70 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-emerald-300">{topicMeta.label}</p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Ghép Cặp Công Thức Toán 9
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Lật mở từng đôi thẻ để ghép đúng <strong>tên khái niệm / định lí</strong> với <strong>công thức toán học</strong> tương ứng. Ghép liên tiếp không sai để kích hoạt điểm thưởng chuỗi!
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPairCount(6)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  pairCount === 6
                    ? 'bg-emerald-600/25 border-emerald-400 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-emerald-700'
                }`}
              >
                <div className="font-bold text-sm">Bàn tiêu chuẩn (6 cặp)</div>
                <div className="text-xs text-slate-400 mt-0.5">12 thẻ · Ôn nhanh công thức trọng tâm</div>
              </button>
              <button
                type="button"
                onClick={() => setPairCount(8)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  pairCount === 8
                    ? 'bg-emerald-600/25 border-emerald-400 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-emerald-700'
                }`}
              >
                <div className="font-bold text-sm">Bàn thử thách (8 cặp)</div>
                <div className="text-xs text-slate-400 mt-0.5">16 thẻ · Thử thách trí nhớ siêu đỉnh</div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => startGame(pairCount)}
              className="w-full py-3.5 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm transition cursor-pointer shadow-lg"
            >
              Chia bài &amp; Bắt đầu
            </button>
          </div>
        )}

        {phase === 'PLAYING' && (
          <div className="max-w-5xl w-full">
            <div
              className={`grid gap-3 sm:gap-4 ${
                pairCount === 6
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {cards.map((tile, idx) => {
                const isMatched = matchedPairIds.includes(tile.pairId);
                const isFaceUp = peeking || isMatched || flippedIds.includes(tile.uid);

                return (
                  <button
                    key={tile.uid}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleCardClick(tile)}
                    className={`min-h-[128px] sm:min-h-[144px] rounded-2xl p-3.5 border text-center transition-all duration-200 flex flex-col items-center justify-center cursor-pointer select-none ${
                      isMatched
                        ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100 scale-[0.98]'
                        : isFaceUp
                        ? tile.side === 'concept'
                          ? 'bg-amber-50 border-amber-300 text-slate-900 shadow-lg'
                          : 'bg-white border-sky-300 text-slate-900 shadow-lg'
                        : 'bg-slate-900/90 border-emerald-700/70 hover:border-amber-400/70 hover:-translate-y-0.5 text-emerald-200 shadow-md'
                    }`}
                  >
                    {!isFaceUp ? (
                      <div className="space-y-1.5">
                        <div className="w-9 h-9 mx-auto rounded-xl bg-emerald-950 border border-emerald-700/80 flex items-center justify-center font-extrabold text-xs text-amber-300 tabular-nums">
                          {idx + 1}
                        </div>
                        <div className="text-[11px] font-medium text-emerald-300/75">
                          Lật thẻ
                        </div>
                      </div>
                    ) : (
                      <div className="w-full space-y-1.5 overflow-hidden">
                        <div
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isMatched
                              ? 'text-emerald-300'
                              : tile.side === 'concept'
                              ? 'text-amber-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {tile.side === 'concept' ? 'Khái niệm' : 'Công thức'}
                        </div>
                        <div className="text-xs sm:text-sm font-semibold leading-snug overflow-x-auto px-1">
                          {tile.isRawMath ? (
                            <MathView math={tile.content} />
                          ) : (
                            <MathView text={tile.content} />
                          )}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {phase === 'VICTORY' && (
          <div className="max-w-lg w-full bg-slate-900/95 border border-emerald-700/70 rounded-3xl p-7 text-center space-y-6 shadow-2xl">
            <div className="flex items-center justify-center gap-1.5">
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-9 h-9 ${
                    n <= stars ? 'text-amber-400 fill-amber-400' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
            <div>
              <p className="text-xs font-semibold text-emerald-300">{topicMeta.label}</p>
              <h2 className="text-2xl font-extrabold mt-1">Xuất sắc! Đã ghép xong tất cả!</h2>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-950/70 rounded-2xl p-4 border border-slate-800 tabular-nums">
              <div>
                <div className="text-2xl font-black text-amber-400">{score}</div>
                <div className="text-xs text-slate-400">Tổng điểm</div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-400">{moves}</div>
                <div className="text-xs text-slate-400">Số lượt lật</div>
              </div>
              <div>
                <div className="text-2xl font-black text-sky-400">{elapsedSec}s</div>
                <div className="text-xs text-slate-400">Thời gian</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => startGame(pairCount)}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi ván mới</span>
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
