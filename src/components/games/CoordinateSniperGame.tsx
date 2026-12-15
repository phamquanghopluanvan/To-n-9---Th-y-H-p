import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import arenaBackdrop from '../../assets/images/math_arena_backdrop_1796056896292.jpg';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Heart,
  Trophy,
  Flame,
  ArrowLeft,
  Clock,
  Crosshair,
} from 'lucide-react';
import { gameSound } from './soundEngine';
import { GameTopicId, getScopeDisplayInfo } from './gameDataBuilder';

interface CoordinateSniperGameProps {
  topicId: GameTopicId;
  lessonId?: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onBackToHub: () => void;
  onFinishScore: (stats: { score: number; maxCombo: number; accuracy: number; modeLabel: string }) => void;
}

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type GameDifficulty = 'standard' | 'blitz';

interface Point2D {
  x: number;
  y: number;
}

interface MathMission {
  id: number;
  category: string;
  prompt: string;
  target: Point2D;
  /** Optional predicate for inequality-region missions where any point in region is valid */
  acceptPredicate?: (p: Point2D) => boolean;
  anchors: Array<{ label: string; point: Point2D; color: string }>;
  explanation: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

const GRID_MIN_X = -5;
const GRID_MAX_X = 5;
const GRID_MIN_Y = -4;
const GRID_MAX_Y = 4;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function inBounds(p: Point2D): boolean {
  return p.x >= GRID_MIN_X && p.x <= GRID_MAX_X && p.y >= GRID_MIN_Y && p.y <= GRID_MAX_Y;
}

type MissionKind =
  | 'point'
  | 'parabola_point'
  | 'line_intersection'
  | 'midpoint'
  | 'circle_center'
  | 'reflection'
  | 'inequality_point';

function getAllowedMissionKinds(topicId: GameTopicId, lessonId?: string | null): MissionKind[] {
  if (lessonId) {
    switch (lessonId) {
      case 'bai-1':
      case 'bai-2':
      case 'bai-3':
        return ['line_intersection', 'point'];
      case 'bai-5':
      case 'bai-6':
        return ['inequality_point', 'point'];
      case 'bai-13':
      case 'bai-16':
      case 'bai-17':
        return ['circle_center', 'reflection'];
      case 'bai-18':
      case 'bai-19':
      case 'bai-20':
        return ['parabola_point', 'reflection', 'point'];
      case 'bai-28':
      case 'bai-29':
      case 'bai-30':
        return ['circle_center', 'midpoint', 'reflection'];
      default:
        break;
    }
  }
  switch (topicId) {
    case 'chuong-1':
      return ['line_intersection', 'point'];
    case 'chuong-2':
      return ['inequality_point', 'point'];
    case 'chuong-5':
    case 'chuong-9':
      return ['circle_center', 'midpoint', 'reflection'];
    case 'chuong-6':
    case 'topic_algebra':
      return ['parabola_point', 'line_intersection', 'point'];
    case 'topic_geometry':
      return ['circle_center', 'reflection', 'midpoint'];
    default:
      return [
        'point',
        'line_intersection',
        'parabola_point',
        'midpoint',
        'circle_center',
        'reflection',
      ];
  }
}

function generateMission(missionId: number, topicId: GameTopicId, lessonId?: string | null): MathMission {
  const allowed = getAllowedMissionKinds(topicId, lessonId);
  const kind = allowed[randInt(0, allowed.length - 1)];

  if (kind === 'inequality_point') {
    const c = randInt(1, 3);
    const gt = Math.random() > 0.5;
    if (gt) {
      return {
        id: missionId,
        category: 'Miền nghiệm BPT',
        prompt: `Bắn trúng MỘT điểm nguyên (x; y) thuộc miền nghiệm của bất phương trình x + y > ${c}`,
        target: { x: c + 1, y: 1 },
        acceptPredicate: (p) => p.x + p.y > c,
        anchors: [
          { label: `(${c};0)`, point: { x: c, y: 0 }, color: '#38bdf8' },
          { label: `(0;${c})`, point: { x: 0, y: c }, color: '#38bdf8' },
        ],
        explanation: `Mọi điểm (x; y) có tổng x + y > ${c} (phía trên đường thẳng x + y = ${c}) đều là nghiệm.`,
      };
    }
    return {
      id: missionId,
      category: 'Miền nghiệm BPT',
      prompt: `Bắn trúng MỘT điểm nguyên (x; y) thuộc miền nghiệm của bất phương trình x − y < -${c}`,
      target: { x: -c - 1, y: 1 },
      acceptPredicate: (p) => p.x - p.y < -c,
      anchors: [
        { label: `(-${c};0)`, point: { x: -c, y: 0 }, color: '#38bdf8' },
        { label: `(0;${c})`, point: { x: 0, y: c }, color: '#38bdf8' },
      ],
      explanation: `Mọi điểm có x − y < -${c} (tức y > x + ${c}) đều thỏa mãn bất phương trình.`,
    };
  }

  if (kind === 'circle_center') {
    const a = randInt(-4, 4);
    const b = randInt(-3, 3);
    const r = randInt(2, 5);
    const xTerm = a === 0 ? 'x²' : a > 0 ? `(x − ${a})²` : `(x + ${Math.abs(a)})²`;
    const yTerm = b === 0 ? 'y²' : b > 0 ? `(y − ${b})²` : `(y + ${Math.abs(b)})²`;
    return {
      id: missionId,
      category: 'Tâm đường tròn',
      prompt: `Xác định tâm I của đường tròn (C): ${xTerm} + ${yTerm} = ${r * r}`,
      target: { x: a, y: b },
      anchors: [],
      explanation: `Đường tròn (x − a)² + (y − b)² = R² có tâm I(${a}; ${b}) và bán kính R = ${r}.`,
    };
  }

  if (kind === 'reflection') {
    const ax = randInt(-4, 4) || 2;
    const ay = randInt(-3, 3) || 2;
    const axis = randInt(0, 2);
    if (axis === 0) {
      return {
        id: missionId,
        category: 'Đối xứng trục Ox',
        prompt: `Cho A(${ax}; ${ay}). Tìm tọa độ điểm A' đối xứng với A qua trục hoành Ox`,
        target: { x: ax, y: -ay },
        anchors: [{ label: `A(${ax};${ay})`, point: { x: ax, y: ay }, color: '#f59e0b' }],
        explanation: `Đối xứng qua Ox giữ nguyên hoành độ và đổi dấu tung độ: A'(${ax}; ${-ay}).`,
      };
    }
    if (axis === 1) {
      return {
        id: missionId,
        category: 'Đối xứng trục Oy',
        prompt: `Cho A(${ax}; ${ay}). Tìm tọa độ điểm A' đối xứng với A qua trục tung Oy`,
        target: { x: -ax, y: ay },
        anchors: [{ label: `A(${ax};${ay})`, point: { x: ax, y: ay }, color: '#f59e0b' }],
        explanation: `Đối xứng qua Oy đổi dấu hoành độ và giữ nguyên tung độ: A'(${-ax}; ${ay}).`,
      };
    }
    return {
      id: missionId,
      category: 'Đối xứng tâm O',
      prompt: `Cho A(${ax}; ${ay}). Tìm điểm A' đối xứng với A qua gốc tọa độ O(0; 0)`,
      target: { x: -ax, y: -ay },
      anchors: [{ label: `A(${ax};${ay})`, point: { x: ax, y: ay }, color: '#f59e0b' }],
      explanation: `Đối xứng qua gốc O đổi dấu cả hai tọa độ: A'(${-ax}; ${-ay}).`,
    };
  }

  if (kind === 'line_intersection') {
    const x0 = randInt(-3, 3);
    const y0 = randInt(-3, 3);
    return {
      id: missionId,
      category: 'Nghiệm hệ phương trình',
      prompt: `Bắn trúng nghiệm (x; y) của hệ: x + y = ${x0 + y0} và x − y = ${x0 - y0}`,
      target: { x: x0, y: y0 },
      anchors: [],
      explanation: `Cộng hai phương trình: 2x = ${2 * x0} ⇒ x = ${x0}, suy ra y = ${y0}.`,
    };
  }

  if (kind === 'parabola_point') {
    const a = randInt(0, 1) === 0 ? 1 : -1;
    const xVal = randInt(1, 2) * (Math.random() > 0.5 ? 1 : -1);
    const yVal = a * xVal * xVal;
    const aLabel = a === 1 ? 'x²' : '−x²';
    return {
      id: missionId,
      category: 'Đồ thị hàm số y = ax²',
      prompt: `Tìm điểm thuộc đồ thị y = ${aLabel} có hoành độ x = ${xVal}`,
      target: { x: xVal, y: yVal },
      anchors: [{ label: 'O(0;0)', point: { x: 0, y: 0 }, color: '#38bdf8' }],
      explanation: `Thay x = ${xVal} vào y = ${aLabel} ta được y = ${yVal} ⇒ điểm (${xVal}; ${yVal}).`,
    };
  }

  const tx = randInt(-4, 4);
  const ty = randInt(-3, 3);
  return {
    id: missionId,
    category: 'Tọa độ điểm',
    prompt: `Bắn trúng điểm M(${tx}; ${ty}) trên mặt phẳng Oxy`,
    target: { x: tx, y: ty },
    anchors: [],
    explanation: `Điểm M có hoành độ x = ${tx} và tung độ y = ${ty}.`,
  };
}

export const CoordinateSniperGame: React.FC<CoordinateSniperGameProps> = ({
  topicId,
  lessonId,
  muted,
  onToggleMute,
  onBackToHub,
  onFinishScore,
}) => {
  const topicMeta = useMemo(() => getScopeDisplayInfo(topicId, lessonId), [topicId, lessonId]);

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<GameDifficulty>('standard');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(60);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [mission, setMission] = useState<MathMission>(() => generateMission(1, topicId, lessonId));
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [cursorGrid, setCursorGrid] = useState<Point2D>({ x: 0, y: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const shakeRef = useRef<number>(0);
  const animRef = useRef<number>(0);

  const startGame = useCallback(
    (mode: GameDifficulty = difficulty) => {
      gameSound.playClick();
      setDifficulty(mode);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setLives(mode === 'blitz' ? 2 : 3);
      setTimeLeft(mode === 'blitz' ? 45 : 75);
      setHits(0);
      setAttempts(0);
      setFeedback(null);
      setMission(generateMission(1, topicId, lessonId));
      particlesRef.current = [];
      ripplesRef.current = [];
      setPhase('PLAYING');
    },
    [difficulty, topicId, lessonId]
  );

  const finishGame = useCallback(
    (finalScore: number, finalMaxCombo: number, finalHits: number, finalAttempts: number) => {
      setPhase('GAME_OVER');
      gameSound.playVictory();
      const acc = finalAttempts > 0 ? Math.round((finalHits / finalAttempts) * 100) : 0;
      onFinishScore({
        score: finalScore,
        maxCombo: finalMaxCombo,
        accuracy: acc,
        modeLabel: `Xạ thủ Oxy · ${topicMeta.shortLabel}`,
      });
    },
    [onFinishScore, topicMeta.shortLabel]
  );

  // Timer
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    if (timeLeft <= 0) {
      finishGame(score, maxCombo, hits, attempts);
      return;
    }
    const t = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, timeLeft, score, maxCombo, hits, attempts, finishGame]);

  const spawnBurst = (px: number, py: number, color: string) => {
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.2;
      const speed = 1.6 + Math.random() * 3.8;
      particlesRef.current.push({
        x: px,
        y: py,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 24 + Math.random() * 14,
        color,
        size: 2.5 + Math.random() * 3,
      });
    }
    ripplesRef.current.push({
      x: px,
      y: py,
      radius: 8,
      maxRadius: 56,
      color,
      alpha: 0.9,
    });
  };

  const getBoardTransform = (width: number, height: number) => {
    const padX = Math.max(46, width * 0.08);
    const padY = Math.max(38, height * 0.09);
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const step = Math.min(usableW / (GRID_MAX_X - GRID_MIN_X), usableH / (GRID_MAX_Y - GRID_MIN_Y));
    const cx = width / 2;
    const cy = height / 2;
    return {
      step,
      cx,
      cy,
      toPx: (pt: Point2D) => ({ x: cx + pt.x * step, y: cy - pt.y * step }),
      toGrid: (px: number, py: number): Point2D => ({
        x: Math.max(GRID_MIN_X, Math.min(GRID_MAX_X, Math.round((px - cx) / step))),
        y: Math.max(GRID_MIN_Y, Math.min(GRID_MAX_Y, Math.round((cy - py) / step))),
      }),
    };
  };

  const fireAtGridPoint = useCallback(
    (pt: Point2D) => {
      if (phase !== 'PLAYING') return;
      const canvas = canvasRef.current;
      const tr = canvas ? getBoardTransform(canvas.width, canvas.height) : null;
      const pxPos = tr ? tr.toPx(pt) : { x: 300, y: 200 };

      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      const isHit = mission.acceptPredicate
        ? mission.acceptPredicate(pt)
        : pt.x === mission.target.x && pt.y === mission.target.y;

      if (isHit) {
        const nextCombo = combo + 1;
        const nextMaxCombo = Math.max(maxCombo, nextCombo);
        const gained = 100 + (nextCombo - 1) * 30 + (difficulty === 'blitz' ? 30 : 0);
        const nextScore = score + gained;
        const nextHits = hits + 1;

        setScore(nextScore);
        setCombo(nextCombo);
        setMaxCombo(nextMaxCombo);
        setHits(nextHits);
        setTimeLeft((t) => Math.min(90, t + 3));
        setFeedback({ text: `Trúng đích (+${gained} điểm)! ${mission.explanation}`, ok: true });
        gameSound.playHit(nextCombo);
        spawnBurst(pxPos.x, pxPos.y, '#10b981');
        setMission(generateMission(mission.id + 1, topicId, lessonId));
      } else {
        const nextLives = lives - 1;
        setCombo(0);
        setLives(nextLives);
        shakeRef.current = 12;
        gameSound.playMiss();
        spawnBurst(pxPos.x, pxPos.y, '#f43f5e');
        setFeedback({
          text: `Bạn chọn (${pt.x}; ${pt.y}). ${mission.explanation}`,
          ok: false,
        });
        if (nextLives <= 0) {
          finishGame(score, maxCombo, hits, nextAttempts);
        } else {
          setMission(generateMission(mission.id + 1, topicId, lessonId));
        }
      }
    },
    [phase, attempts, mission, combo, maxCombo, difficulty, score, hits, lives, topicId, lessonId, finishGame]
  );

  // Keyboard aiming + Space/Enter to fire
  useEffect(() => {
    if (phase !== 'PLAYING') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setCursorGrid((p) => ({ ...p, y: Math.min(GRID_MAX_Y, p.y + 1) }));
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setCursorGrid((p) => ({ ...p, y: Math.max(GRID_MIN_Y, p.y - 1) }));
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setCursorGrid((p) => ({ ...p, x: Math.max(GRID_MIN_X, p.x - 1) }));
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setCursorGrid((p) => ({ ...p, x: Math.min(GRID_MAX_X, p.x + 1) }));
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        fireAtGridPoint(cursorGrid);
      } else if (e.key === 'Escape') {
        setPhase('PAUSED');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, cursorGrid, fireAtGridPoint]);

  // Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = Math.max(360, Math.min(540, parent.clientHeight || 460));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const tr = getBoardTransform(w, h);

      ctx.save();
      if (shakeRef.current > 0) {
        const dx = (Math.random() - 0.5) * shakeRef.current;
        const dy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(dx, dy);
        shakeRef.current *= 0.84;
        if (shakeRef.current < 0.4) shakeRef.current = 0;
      }

      // Deep blueprint slate background
      ctx.fillStyle = '#091124';
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      for (let gx = GRID_MIN_X; gx <= GRID_MAX_X; gx++) {
        const p1 = tr.toPx({ x: gx, y: GRID_MIN_Y });
        const p2 = tr.toPx({ x: gx, y: GRID_MAX_Y });
        ctx.strokeStyle = gx === 0 ? 'rgba(148, 163, 184, 0.7)' : 'rgba(51, 65, 85, 0.55)';
        ctx.lineWidth = gx === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        if (gx !== 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 11px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(String(gx), p1.x, tr.cy + 16);
        }
      }

      for (let gy = GRID_MIN_Y; gy <= GRID_MAX_Y; gy++) {
        const p1 = tr.toPx({ x: GRID_MIN_X, y: gy });
        const p2 = tr.toPx({ x: GRID_MAX_X, y: gy });
        ctx.strokeStyle = gy === 0 ? 'rgba(148, 163, 184, 0.7)' : 'rgba(51, 65, 85, 0.55)';
        ctx.lineWidth = gy === 0 ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        if (gy !== 0) {
          ctx.fillStyle = '#94a3b8';
          ctx.font = '600 11px JetBrains Mono, monospace';
          ctx.textAlign = 'right';
          ctx.fillText(String(gy), tr.cx - 8, p1.y + 4);
        }
      }

      // Origin & Axes labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '700 12px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('O', tr.cx - 8, tr.cy + 16);
      const xEnd = tr.toPx({ x: GRID_MAX_X, y: 0 });
      const yEnd = tr.toPx({ x: 0, y: GRID_MAX_Y });
      ctx.textAlign = 'left';
      ctx.fillText('x', xEnd.x + 10, xEnd.y + 4);
      ctx.textAlign = 'center';
      ctx.fillText('y', yEnd.x, yEnd.y - 10);

      // Anchor points
      mission.anchors.forEach((a) => {
        const pt = tr.toPx(a.point);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = a.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 12px Plus Jakarta Sans, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(a.label, pt.x + 10, pt.y - 8);
      });

      // Crosshair on cursorGrid
      if (phase === 'PLAYING') {
        const cur = tr.toPx(cursorGrid);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cur.x, cur.y, 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cur.x - 19, cur.y);
        ctx.lineTo(cur.x + 19, cur.y);
        ctx.moveTo(cur.x, cur.y - 19);
        ctx.lineTo(cur.x, cur.y + 19);
        ctx.stroke();

        // Live coordinate label near reticle
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.fillRect(cur.x + 16, cur.y - 24, 62, 20);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '700 11px JetBrains Mono, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`(${cursorGrid.x};${cursorGrid.y})`, cur.x + 21, cur.y - 10);
      }

      // Ripples
      ripplesRef.current = ripplesRef.current.filter((r) => r.alpha > 0.03);
      ripplesRef.current.forEach((r) => {
        r.radius += 2.6;
        r.alpha *= 0.9;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // Particles
      particlesRef.current = particlesRef.current.filter((p) => p.life < p.maxLife);
      particlesRef.current.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      ctx.restore();
      animRef.current = requestAnimationFrame(draw);
    };

    animRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [mission, cursorGrid, phase]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tr = getBoardTransform(canvas.width, canvas.height);
    setCursorGrid(tr.toGrid(e.clientX - rect.left, e.clientY - rect.top));
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (phase !== 'PLAYING') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const tr = getBoardTransform(canvas.width, canvas.height);
    const pt = tr.toGrid(e.clientX - rect.left, e.clientY - rect.top);
    setCursorGrid(pt);
    fireAtGridPoint(pt);
  };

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
            <div className="text-sm font-bold text-white truncate">Xạ Thủ Tọa Độ Oxy</div>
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
            <span className={`flex items-center gap-1 ${timeLeft <= 10 ? 'text-rose-400' : 'text-sky-300'}`}>
              <Clock className="w-4 h-4" />
              {timeLeft}s
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: difficulty === 'blitz' ? 2 : 3 }).map((_, idx) => (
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

        <div className="flex items-center gap-2">
          {phase === 'PLAYING' && (
            <button
              type="button"
              onClick={() => setPhase('PAUSED')}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Tạm dừng"
            >
              <Pause className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Âm thanh"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6">
        {phase === 'TITLE_MENU' && (
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
            <div className="h-44 relative overflow-hidden">
              <img
                src={arenaBackdrop}
                alt="Xạ thủ tọa độ Oxy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-linear-to-t from-slate-900 via-slate-900/40 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6">
                <p className="text-xs font-semibold text-amber-300">{topicMeta.label}</p>
                <h2 className="text-2xl font-extrabold text-white">Xạ Thủ Tọa Độ Oxy</h2>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <p className="text-sm text-slate-300 leading-relaxed">
                Rê chuột (hoặc dùng phím mũi tên + Space) để ngắm và bắn chuẩn xác vào tọa độ mục tiêu: điểm, nghiệm hệ phương trình, điểm trên parabol y = ax², trung điểm, tâm đường tròn hoặc điểm đối xứng.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => startGame('standard')}
                  className="p-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4" />
                  <span>Tiêu chuẩn (75s · 3 tim)</span>
                </button>
                <button
                  type="button"
                  onClick={() => startGame('blitz')}
                  className="p-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 font-extrabold text-sm transition cursor-pointer flex items-center justify-center gap-2"
                >
                  <Crosshair className="w-4 h-4" />
                  <span>Tốc chiến (45s · +Điểm)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {(phase === 'PLAYING' || phase === 'PAUSED') && (
          <div className="max-w-4xl w-full space-y-3 relative">
            {/* Mission Bar */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                  {mission.category}
                </span>
                <p className="text-sm sm:text-base font-bold text-white">{mission.prompt}</p>
              </div>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                Tâm ngắm: ({cursorGrid.x}; {cursorGrid.y})
              </span>
            </div>

            {/* Interactive Oxy Canvas */}
            <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl h-[420px] sm:h-[470px]">
              <canvas
                ref={canvasRef}
                onPointerMove={handleCanvasPointerMove}
                onClick={handleCanvasClick}
                className="w-full h-full block cursor-crosshair touch-none"
              />

              {phase === 'PAUSED' && (
                <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center">
                  <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-4 w-72">
                    <h3 className="text-lg font-bold">Đang tạm dừng</h3>
                    <button
                      type="button"
                      onClick={() => setPhase('PLAYING')}
                      className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
                    >
                      Tiếp tục chơi
                    </button>
                    <button
                      type="button"
                      onClick={onBackToHub}
                      className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
                    >
                      Về kho trò chơi
                    </button>
                  </div>
                </div>
              )}
            </div>

            {feedback && (
              <div
                className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-medium ${
                  feedback.ok
                    ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/70 border-rose-500/40 text-rose-200'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-7 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-400">{topicMeta.label}</p>
              <h2 className="text-2xl font-extrabold mt-1">Kết thúc lượt bắn tọa độ!</h2>
            </div>
            <div className="grid grid-cols-3 gap-3 bg-slate-950/70 rounded-2xl p-4 border border-slate-800 tabular-nums">
              <div>
                <div className="text-2xl font-black text-amber-400">{score}</div>
                <div className="text-xs text-slate-400">Tổng điểm</div>
              </div>
              <div>
                <div className="text-2xl font-black text-emerald-400">
                  {attempts > 0 ? Math.round((hits / attempts) * 100) : 0}%
                </div>
                <div className="text-xs text-slate-400">
                  Trúng {hits}/{attempts}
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
                onClick={() => startGame(difficulty)}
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
                <span>Kho trò chơi</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
