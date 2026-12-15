import React, { useState, useId } from 'react';
import { MathView } from './MathView';
import { DiagramType, Question } from '../types/math';
import { Sliders, Compass } from 'lucide-react';
import { renderSgkExerciseDiagram } from './diagrams/sgkExerciseDiagramMap';
import { renderQuestionSpecificDiagram } from './diagrams/questionDiagramResolver';

export type { DiagramType };

interface MathDiagramProps {
  type?: DiagramType;
  exerciseNumber?: string;
  questionText?: string;
  question?: Question;
  title?: string;
  caption?: string;
  interactive?: boolean;
  compact?: boolean;
}

/**
 * Smartly infer the most accurate DiagramType for any practice/exam Question
 * based on its chapter, lesson, and mathematical keywords.
 */
export function inferQuestionDiagramType(q: Question): DiagramType | null {
  const text = `${q.prompt} ${q.explanation || ''}`.toLowerCase();

  if (q.chapterId === 'chuong-1') {
    if (text.includes('hệ phương trình') || text.includes('giao điểm') || text.includes('đường thẳng')) {
      return 'line_plane';
    }
    return null;
  }

  if (q.chapterId === 'chuong-2') {
    if (text.includes('bất phương trình') || text.includes('trục số') || text.includes('x >') || text.includes('x <') || text.includes('\\ge') || text.includes('\\le')) {
      return 'number_line';
    }
    return null;
  }

  if (q.chapterId === 'chuong-4') {
    if (text.includes('tháp') || text.includes('chiều cao') || text.includes('góc nâng') || text.includes('cột cờ') || text.includes('bóng')) {
      return 'tower_height';
    }
    return 'triangle_trig';
  }

  if (q.chapterId === 'chuong-5' || q.chapterId === 'chuong-9') {
    if (text.includes('đường tròn') || text.includes('tiếp tuyến') || text.includes('bán kính') || text.includes('nội tiếp') || text.includes('dây')) {
      return 'circle_plane';
    }
    return null;
  }

  if (q.chapterId === 'chuong-6') {
    if (text.includes('parabol') || text.includes('đồ thị') || text.includes('ax^2') || text.includes('y =')) {
      return 'parabola';
    }
    return null;
  }

  if (q.chapterId === 'chuong-8') {
    if (text.includes('đồng xu') || text.includes('xúc xắc') || text.includes('xác suất') || text.includes('biến cố') || text.includes('gieo')) {
      return 'tree_diagram';
    }
    return null;
  }

  if (q.chapterId === 'hoat-dong-thuc-hanh') {
    return 'tower_height';
  }

  return null;
}

// Crisp label with white halo so labels NEVER clash with diagram lines
const HaloText: React.FC<{
  x: number;
  y: number;
  fill?: string;
  fontSize?: number;
  fontWeight?: string | number;
  textAnchor?: 'start' | 'middle' | 'end';
  fontStyle?: 'normal' | 'italic';
  children: React.ReactNode;
}> = ({
  x,
  y,
  fill = '#0f172a',
  fontSize = 11,
  fontWeight = 700,
  textAnchor = 'start',
  fontStyle = 'normal',
  children,
}) => (
  <text
    x={x}
    y={y}
    fill={fill}
    fontSize={fontSize}
    fontWeight={fontWeight}
    textAnchor={textAnchor}
    fontStyle={fontStyle}
    stroke="#ffffff"
    strokeWidth={3.2}
    paintOrder="stroke"
    strokeLinejoin="round"
  >
    {children}
  </text>
);

// Helper to draw an exact rotated right-angle symbol at vertex V along unit vectors u1 and u2
function rightAnglePath(
  vx: number,
  vy: number,
  u1x: number,
  u1y: number,
  u2x: number,
  u2y: number,
  size = 10
): string {
  const p1x = vx + u1x * size;
  const p1y = vy + u1y * size;
  const p2x = vx + (u1x + u2x) * size;
  const p2y = vy + (u1y + u2y) * size;
  const p3x = vx + u2x * size;
  const p3y = vy + u2y * size;
  return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)}`;
}

// Helper for a clean SVG arc from angle1 to angle2 (radians, SVG coords)
function arcPath(
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number,
  sweepFlag: 0 | 1
): string {
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${sweepFlag} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

// Helper to draw equal-length tick mark(s) perpendicular to segment AB
function segmentTicks(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  count: 1 | 2 = 1,
  halfLen = 4.5
): string {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const offsets = count === 1 ? [0] : [-3, 3];
  return offsets
    .map((off) => {
      const cx = mx + ux * off;
      const cy = my + uy * off;
      return `M ${(cx - nx * halfLen).toFixed(1)} ${(cy - ny * halfLen).toFixed(1)} L ${(cx + nx * halfLen).toFixed(1)} ${(cy + ny * halfLen).toFixed(1)}`;
    })
    .join(' ');
}

export const MathDiagram: React.FC<MathDiagramProps> = ({
  type,
  exerciseNumber,
  questionText,
  question,
  title,
  caption,
  interactive = false,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');

  // Interactive states (collapsed by default so students focus cleanly on the diagram)
  const [showControls, setShowControls] = useState<boolean>(false);
  const [paraA, setParaA] = useState<number>(1);
  const [paraB, setParaB] = useState<number>(-2);
  const [paraC, setParaC] = useState<number>(-3);
  const [triangleAngleA, setTriangleAngleA] = useState<number>(60);
  const [unitAngle, setUnitAngle] = useState<number>(135);
  const [conicType, setConicType] = useState<'ellipse' | 'hyperbola' | 'parabola'>('ellipse');

  const svgMaxW = compact ? 'max-w-[340px]' : 'max-w-[420px]';
  const hasInteractiveControls =
    interactive &&
    !compact &&
    (type === 'parabola' || type === 'triangle_trig' || type === 'unit_circle' || type === 'conics');

  // Shared SVG marker definitions (unique IDs per component instance so multiple diagrams never clash)
  const renderDefs = () => (
    <defs>
      <pattern id={`grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
        <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#e2e8f0" strokeWidth="0.8" />
      </pattern>
      <pattern id={`hatch-red-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#fca5a5" strokeWidth="1.5" />
      </pattern>
      <pattern id={`hatch-slate-${uid}`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" strokeWidth="1.4" />
      </pattern>
      {[
        { name: 'axis', color: '#334155' },
        { name: 'blue', color: '#2563eb' },
        { name: 'amber', color: '#d97706' },
        { name: 'rose', color: '#dc2626' },
        { name: 'emerald', color: '#059669' },
        { name: 'indigo', color: '#4f46e5' },
      ].map((m) => (
        <marker
          key={m.name}
          id={`arr-${m.name}-${uid}`}
          viewBox="0 0 10 10"
          refX="8.5"
          refY="5"
          markerWidth="6.5"
          markerHeight="6.5"
          orient="auto-start-reverse"
        >
          <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill={m.color} />
        </marker>
      ))}
    </defs>
  );

  // --- 1. PARABOLA (Hàm số bậc hai) ---
  const renderParabola = () => {
    const a = paraA;
    const b = paraB;
    const c = paraC;
    const xv = -b / (2 * a);
    const yv = a * xv * xv + b * xv + c;
    const delta = b * b - 4 * a * c;
    const roots =
      delta > 0
        ? [(-b - Math.sqrt(delta)) / (2 * a), (-b + Math.sqrt(delta)) / (2 * a)]
        : delta === 0
          ? [xv]
          : [];

    const cx = 180;
    const cy = 150;
    const scale = 24;
    const mapX = (x: number) => cx + x * scale;
    const mapY = (y: number) => cy - y * scale;

    const pts: string[] = [];
    for (let x = -6.5; x <= 6.5; x += 0.08) {
      const y = a * x * x + b * x + c;
      if (y >= -5.8 && y <= 5.8) {
        pts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
      }
    }

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 300" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="300" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="16" y1={cy} x2="344" y2={cy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="286" x2={cx} y2="14" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={cy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={cx + 9} y={20} fontStyle="italic">y</HaloText>
            <HaloText x={cx - 12} y={cy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Ticks */}
            {[-4, -2, 2, 4].map((n) => (
              <g key={`tx-${n}`}>
                <line x1={mapX(n)} y1={cy - 3} x2={mapX(n)} y2={cy + 3} stroke="#64748b" strokeWidth="1" />
                <HaloText x={mapX(n)} y={cy + 14} textAnchor="middle" fill="#64748b" fontSize={9} fontWeight={600}>{n}</HaloText>
              </g>
            ))}
            {[-4, -2, 2, 4].map((n) => (
              <g key={`ty-${n}`}>
                <line x1={cx - 3} y1={mapY(n)} x2={cx + 3} y2={mapY(n)} stroke="#64748b" strokeWidth="1" />
                <HaloText x={cx - 8} y={mapY(n) + 3} textAnchor="end" fill="#64748b" fontSize={9} fontWeight={600}>{n}</HaloText>
              </g>
            ))}

            {/* Axis of symmetry */}
            {xv >= -6 && xv <= 6 && (
              <>
                <line
                  x1={mapX(xv)}
                  y1="18"
                  x2={mapX(xv)}
                  y2="282"
                  stroke="#d97706"
                  strokeWidth="1.4"
                  strokeDasharray="5 3"
                />
                <HaloText x={mapX(xv) + 6} y={32} fill="#b45309" fontSize={10}>
                  x = {Number(xv.toFixed(1))}
                </HaloText>
              </>
            )}

            {/* Exact sampled parabola */}
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.6" points={pts.join(' ')} strokeLinecap="round" strokeLinejoin="round" />

            {/* Y-intercept */}
            {c >= -5.5 && c <= 5.5 && (
              <circle cx={cx} cy={mapY(c)} r="3.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.2" />
            )}

            {/* Real roots on Ox */}
            {roots.map((r, idx) =>
              r >= -6.2 && r <= 6.2 ? (
                <g key={idx}>
                  <circle cx={mapX(r)} cy={cy} r="4" fill="#059669" stroke="#ffffff" strokeWidth="1.3" />
                  <HaloText x={mapX(r)} y={cy - 9} textAnchor="middle" fill="#047857" fontSize={9.5}>
                    {Number(r.toFixed(1))}
                  </HaloText>
                </g>
              ) : null
            )}

            {/* Vertex I */}
            {xv >= -6 && xv <= 6 && yv >= -5.5 && yv <= 5.5 && (
              <g>
                <circle cx={mapX(xv)} cy={mapY(yv)} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
                <HaloText
                  x={mapX(xv) + (xv > 1.5 ? -8 : 8)}
                  y={mapY(yv) + (a > 0 ? 17 : -10)}
                  textAnchor={xv > 1.5 ? 'end' : 'start'}
                  fill="#b91c1c"
                  fontSize={10.5}
                >
                  I({Number(xv.toFixed(1))}; {Number(yv.toFixed(1))})
                </HaloText>
              </g>
            )}
          </svg>
        </div>

        {interactive && !compact && showControls && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-600" />
                <span>Điều chỉnh hệ số Parabol:</span>
              </span>
              <span className="font-mono text-blue-700 tabular-nums">
                y = {a}x² {b >= 0 ? `+ ${b}` : `- ${Math.abs(b)}`}x {c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-500 block tabular-nums">a = {a}</label>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.5"
                  value={a}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setParaA(val === 0 ? 0.5 : val);
                  }}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block tabular-nums">b = {b}</label>
                <input
                  type="range"
                  min="-4"
                  max="4"
                  step="0.5"
                  value={b}
                  onChange={(e) => setParaB(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-500 block tabular-nums">c = {c}</label>
                <input
                  type="range"
                  min="-4"
                  max="4"
                  step="0.5"
                  value={c}
                  onChange={(e) => setParaC(parseFloat(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
            <div className="text-[11px] text-slate-600 pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 tabular-nums">
              <MathView text={`Đỉnh $I(${Number(xv.toFixed(2))}; ${Number(yv.toFixed(2))})$`} />
              <MathView text={`$\\Delta = ${Number(delta.toFixed(1))}$ (${delta > 0 ? '2 nghiệm phân biệt' : delta === 0 ? 'nghiệm kép' : 'vô nghiệm'})`} />
            </div>
          </div>
        )}
      </div>
    );
  };

  // --- 2. NUMBER LINE (Tập hợp số thực & Giao/Hợp khoảng) ---
  const renderNumberLine = () => {
    const axisLeft = 108;
    const mapX = (val: number) => axisLeft + 18 + (val + 5) * 19.5;
    const xM3 = mapX(-3);
    const x0 = mapX(0);
    const x4 = mapX(4);
    const x6 = mapX(6);

    return (
      <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
        <svg viewBox="0 0 390 185" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
          {renderDefs()}

          {/* Track 1: A = (-3; 4] */}
          <HaloText x={12} y={46} fill="#2563eb" fontSize={10}>A = (-3; 4]</HaloText>
          <line x1={axisLeft} y1="42" x2="368" y2="42" stroke="#64748b" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
          <rect x={axisLeft} y="34" width={xM3 - axisLeft} height="16" fill={`url(#hatch-slate-${uid})`} />
          <rect x={x4} y="34" width={356 - x4} height="16" fill={`url(#hatch-slate-${uid})`} />
          <line x1={xM3} y1="42" x2={x4} y2="42" stroke="#2563eb" strokeWidth="4" />
          <circle cx={xM3} cy="42" r="4.5" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
          <circle cx={x4} cy="42" r="4.5" fill="#2563eb" />
          <HaloText x={xM3} y={62} textAnchor="middle" fill="#2563eb" fontSize={10}>-3</HaloText>
          <HaloText x={x4} y={62} textAnchor="middle" fill="#2563eb" fontSize={10}>4</HaloText>

          {/* Track 2: B = [0; 6) */}
          <HaloText x={12} y={102} fill="#d97706" fontSize={10}>B = [0; 6)</HaloText>
          <line x1={axisLeft} y1="98" x2="368" y2="98" stroke="#64748b" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
          <rect x={axisLeft} y="90" width={x0 - axisLeft} height="16" fill={`url(#hatch-slate-${uid})`} />
          <rect x={x6} y="90" width={356 - x6} height="16" fill={`url(#hatch-slate-${uid})`} />
          <line x1={x0} y1="98" x2={x6} y2="98" stroke="#d97706" strokeWidth="4" />
          <circle cx={x0} cy="98" r="4.5" fill="#d97706" />
          <circle cx={x6} cy="98" r="4.5" fill="#ffffff" stroke="#d97706" strokeWidth="2" />
          <HaloText x={x0} y={118} textAnchor="middle" fill="#d97706" fontSize={10}>0</HaloText>
          <HaloText x={x6} y={118} textAnchor="middle" fill="#d97706" fontSize={10}>6</HaloText>

          {/* Vertical alignment dashed lines for intersection */}
          <line x1={x0} y1="36" x2={x0} y2="156" stroke="#059669" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1={x4} y1="36" x2={x4} y2="156" stroke="#059669" strokeWidth="1.2" strokeDasharray="3 3" />

          {/* Track 3: A ∩ B = [0; 4] */}
          <HaloText x={12} y={156} fill="#059669" fontSize={10}>A ∩ B = [0; 4]</HaloText>
          <line x1={axisLeft} y1="152" x2="368" y2="152" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
          <rect x={x0} y="145" width={x4 - x0} height="14" fill="rgba(5, 150, 105, 0.22)" rx="3" />
          <line x1={x0} y1="152" x2={x4} y2="152" stroke="#059669" strokeWidth="4.5" />
          <circle cx={x0} cy="152" r="4.5" fill="#059669" />
          <circle cx={x4} cy="152" r="4.5" fill="#059669" />
          <HaloText x={x0} y={172} textAnchor="middle" fill="#059669" fontSize={10}>0</HaloText>
          <HaloText x={x4} y={172} textAnchor="middle" fill="#059669" fontSize={10}>4</HaloText>
        </svg>
      </div>
    );
  };

  // --- 3. TRIANGLE TRIG (Hệ thức lượng & Đường tròn ngoại tiếp chính xác) ---
  const renderTriangleTrig = () => {
    // Base B(58, 200), C(302, 200). Vertex A varies cleanly with triangleAngleA
    const bx = 58;
    const by = 200;
    const cx = 302;
    const cy = 200;
    // Place A on an arc/height so angle A corresponds naturally
    const ax = 135;
    const ay = 38 + (90 - triangleAngleA) * 0.9;

    // Compute exact circumcenter (Ox, Oy) and circumradius R of triangle ABC
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cx * cx + cy * cy;
    const ox = (a2 * (by - cy) + b2 * (cy - ay) + c2 * (ay - by)) / d;
    const oy = (a2 * (cx - bx) + b2 * (ax - cx) + c2 * (bx - ax)) / d;
    const R = Math.hypot(ax - ox, ay - oy);

    // Exact angle A arc between AB and AC
    const angAB = Math.atan2(by - ay, bx - ax);
    const angAC = Math.atan2(cy - ay, cx - ax);

    // True interior angle at A in degrees
    const v1x = bx - ax;
    const v1y = by - ay;
    const v2x = cx - ax;
    const v2y = cy - ay;
    const realAngleA = Math.round(
      (Math.acos((v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y))) * 180) / Math.PI
    );

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 250" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Exact circumcircle passing precisely through A, B, C */}
            {R < 220 && (
              <circle
                cx={ox}
                cy={oy}
                r={R}
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="1.4"
                strokeDasharray="5 3"
              />
            )}

            {/* Circumcenter O and radius R */}
            {oy > 15 && oy < 235 && (
              <>
                <line x1={ox} y1={oy} x2={cx} y2={cy} stroke="#6366f1" strokeWidth="1.2" strokeDasharray="3 2" />
                <circle cx={ox} cy={oy} r="3" fill="#6366f1" />
                <HaloText x={ox + 6} y={oy - 4} fill="#4f46e5" fontSize={10}>O</HaloText>
                <HaloText x={(ox + cx) / 2 + 4} y={(oy + cy) / 2 - 4} fill="#4f46e5" fontSize={10} fontStyle="italic">R</HaloText>
              </>
            )}

            {/* Triangle ABC */}
            <polygon
              points={`${ax},${ay} ${bx},${by} ${cx},${cy}`}
              fill="rgba(37, 99, 235, 0.08)"
              stroke="#2563eb"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Altitude AH perpendicular to BC */}
            <line x1={ax} y1={ay} x2={ax} y2={by} stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d={rightAnglePath(ax, by, 1, 0, 0, -1, 10)} fill="none" stroke="#dc2626" strokeWidth="1.3" />
            <circle cx={ax} cy={by} r="3" fill="#dc2626" />
            <HaloText x={ax - 12} y={by + 14} fill="#b91c1c" fontSize={10}>H</HaloText>
            <HaloText x={ax + 6} y={(ay + by) / 2 + 8} fill="#dc2626" fontSize={10.5} fontStyle="italic">
              h<tspan dy="3" fontSize="8">a</tspan>
            </HaloText>

            {/* Exact Angle A arc */}
            <path d={arcPath(ax, ay, 24, angAC, angAB, 1)} fill="rgba(217, 119, 6, 0.14)" stroke="#d97706" strokeWidth="1.8" />
            <HaloText x={ax + 8} y={ay + 36} fill="#b45309" fontSize={10}>
              {realAngleA}°
            </HaloText>

            {/* Vertices */}
            <circle cx={ax} cy={ay} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax} y={ay - 10} textAnchor="middle" fontSize={12}>A</HaloText>

            <circle cx={bx} cy={by} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx - 12} y={by + 6} textAnchor="end" fontSize={12}>B</HaloText>

            <circle cx={cx} cy={cy} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={cx + 10} y={by + 6} fontSize={12}>C</HaloText>

            {/* Side labels */}
            <HaloText x={(bx + cx) / 2 + 12} y={by + 16} textAnchor="middle" fill="#1d4ed8" fontSize={11} fontStyle="italic">a = BC</HaloText>
            <HaloText x={(ax + cx) / 2 + 10} y={(ay + cy) / 2 - 4} fill="#1d4ed8" fontSize={11} fontStyle="italic">b = AC</HaloText>
            <HaloText x={(ax + bx) / 2 - 12} y={(ay + by) / 2 - 4} textAnchor="end" fill="#1d4ed8" fontSize={11} fontStyle="italic">c = AB</HaloText>
          </svg>
        </div>

        {interactive && !compact && showControls && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-700">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-600" />
                <span>Điều chỉnh góc tam giác ABC:</span>
              </span>
              <span className="text-amber-700 tabular-nums">Góc A ≈ {realAngleA}°</span>
            </div>
            <input
              type="range"
              min="35"
              max="105"
              step="5"
              value={triangleAngleA}
              onChange={(e) => setTriangleAngleA(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        )}
      </div>
    );
  };

  // --- 4. TOWER HEIGHT (Đo chiều cao tháp Bài 3.11 SGK - tỉ lệ góc chuẩn) ---
  const renderTowerHeight = () => {
    // Exact geometry: C(300, 190), D(300, 40) -> h = 150px
    // Wait: to keep A, B clearly readable inside 380px width while preserving exact angles 35° & 40°:
    // If h = 140px: BC = 140 / tan(40°) = 166.8px -> B = 320 - 166.8 = 153.2
    // AC = 140 / tan(35°) = 199.9px -> A = 320 - 199.9 = 120.1 (Wait AB = 33px is a bit tight; let's use A(42, 190), B(156, 190), C(320, 190), D(320, 38) with clear angle arcs 35°, 40° and 5° clearly drawn!)
    const ax = 42, ay = 192;
    const bx = 158, by = 192;
    const cx = 316, cy = 192;
    const dx = 316, dy = 40;

    const angAD = Math.atan2(dy - ay, dx - ax);
    const angBD = Math.atan2(dy - by, dx - bx);
    const angDA = Math.atan2(ay - dy, ax - dx);
    const angDB = Math.atan2(by - dy, bx - dx);

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 380 230" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Ground with subtle earth hatch */}
            <rect x="20" y={cy} width="340" height="10" fill={`url(#hatch-slate-${uid})`} />
            <line x1="20" y1={cy} x2="360" y2={cy} stroke="#334155" strokeWidth="2" />

            {/* Triangle fill */}
            <polygon points={`${ax},${ay} ${bx},${by} ${dx},${dy}`} fill="rgba(37, 99, 235, 0.08)" />
            <polygon points={`${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="rgba(220, 38, 38, 0.06)" />

            {/* Tower CD */}
            <line x1={cx} y1={cy} x2={dx} y2={dy} stroke="#dc2626" strokeWidth="3.5" strokeLinecap="round" />
            <line x1={dx} y1={dy} x2={dx} y2={dy - 14} stroke="#dc2626" strokeWidth="1.5" />
            <circle cx={dx} cy={dy - 14} r="2.5" fill="#dc2626" />

            {/* Right angle at C */}
            <path d={rightAnglePath(cx, cy, -1, 0, 0, -1, 12)} fill="none" stroke="#dc2626" strokeWidth="1.4" />

            {/* Sight lines AD and BD */}
            <line x1={ax} y1={ay} x2={dx} y2={dy} stroke="#2563eb" strokeWidth="1.8" strokeDasharray="5 3" />
            <line x1={bx} y1={by} x2={dx} y2={dy} stroke="#d97706" strokeWidth="1.8" strokeDasharray="5 3" />

            {/* Angle arcs: 35° at A, 40° at B, 5° at D */}
            <path d={arcPath(ax, ay, 36, angAD, 0, 1)} fill="rgba(37, 99, 235, 0.14)" stroke="#2563eb" strokeWidth="1.6" />
            <HaloText x={ax + 40} y={ay - 7} fill="#1d4ed8" fontSize={10}>35°</HaloText>

            <path d={arcPath(bx, by, 30, angBD, 0, 1)} fill="rgba(217, 119, 6, 0.16)" stroke="#d97706" strokeWidth="1.6" />
            <HaloText x={bx + 33} y={by - 8} fill="#b45309" fontSize={10}>40°</HaloText>

            <path d={arcPath(dx, dy, 46, angDB, angDA, 1)} fill="rgba(5, 150, 105, 0.16)" stroke="#059669" strokeWidth="1.6" />
            <HaloText x={dx - 64} y={dy + 42} fill="#047857" fontSize={10}>5°</HaloText>

            {/* Dimension bracket AB = 50m */}
            <line x1={ax} y1={212} x2={bx} y2={212} stroke="#2563eb" strokeWidth="1.4" />
            <line x1={ax} y1={206} x2={ax} y2={218} stroke="#2563eb" strokeWidth="1.4" />
            <line x1={bx} y1={206} x2={bx} y2={218} stroke="#2563eb" strokeWidth="1.4" />
            <HaloText x={(ax + bx) / 2} y={224} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>AB = 50 m</HaloText>

            {/* Vertices & labels */}
            <circle cx={ax} cy={ay} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 4} y={ay - 10} textAnchor="end" fontSize={12}>A</HaloText>

            <circle cx={bx} cy={by} r="4" fill="#d97706" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx - 4} y={by - 10} textAnchor="end" fontSize={12}>B</HaloText>

            <circle cx={cx} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={cx + 8} y={cy + 4} fill="#b91c1c" fontSize={12}>C</HaloText>

            <circle cx={dx} cy={dy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={dx + 8} y={dy + 4} fill="#b91c1c" fontSize={12}>D</HaloText>
            <HaloText x={cx + 12} y={(cy + dy) / 2 + 4} fill="#dc2626" fontSize={11} fontStyle="italic">h = CD</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 5. UNIT CIRCLE (Nửa đường tròn đơn vị lượng giác) ---
  const renderUnitCircle = () => {
    const cx = 180;
    const cy = 166;
    const R = 112;
    const rad = (unitAngle * Math.PI) / 180;
    const cosVal = Math.cos(rad);
    const sinVal = Math.sin(rad);
    const mx = cx + R * cosVal;
    const my = cy - R * sinVal;

    // SVG arc from +x axis (0 rad) counter-clockwise to -rad
    const arcR = 28;
    const axEnd = cx + arcR * Math.cos(-rad);
    const ayEnd = cy + arcR * Math.sin(-rad);

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 205" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="205" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="28" y1={cy} x2="338" y2={cy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="194" x2={cx} y2="18" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={338} y={cy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={cx + 8} y={24} fontStyle="italic">y</HaloText>
            <HaloText x={cx - 12} y={cy + 15} fill="#475569" fontSize={10}>O</HaloText>

            {/* Semicircle R=1 */}
            <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`} fill="rgba(37, 99, 235, 0.06)" stroke="#2563eb" strokeWidth="2.4" />
            <circle cx={cx + R} cy={cy} r="3" fill="#2563eb" />
            <HaloText x={cx + R} y={cy + 16} textAnchor="middle" fill="#1d4ed8" fontSize={10}>1</HaloText>
            <circle cx={cx - R} cy={cy} r="3" fill="#2563eb" />
            <HaloText x={cx - R} y={cy + 16} textAnchor="middle" fill="#1d4ed8" fontSize={10}>-1</HaloText>
            <circle cx={cx} cy={cy - R} r="3" fill="#2563eb" />
            <HaloText x={cx + 10} y={cy - R - 4} fill="#1d4ed8" fontSize={10}>1</HaloText>

            {/* Projections onto Ox and Oy */}
            <line x1={mx} y1={my} x2={mx} y2={cy} stroke="#dc2626" strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={mx} y1={my} x2={cx} y2={my} stroke="#059669" strokeWidth="1.4" strokeDasharray="4 3" />
            {Math.abs(sinVal) > 0.12 && Math.abs(cosVal) > 0.12 && (
              <path
                d={rightAnglePath(mx, cy, cosVal > 0 ? -1 : 1, 0, 0, -1, 8)}
                fill="none"
                stroke="#dc2626"
                strokeWidth="1.1"
              />
            )}

            {/* Radius OM */}
            <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#d97706" strokeWidth="2.4" />

            {/* Angle arc */}
            {unitAngle > 0 && unitAngle < 180 && (
              <path
                d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${axEnd.toFixed(1)} ${ayEnd.toFixed(1)}`}
                fill="rgba(217, 119, 6, 0.16)"
                stroke="#d97706"
                strokeWidth="1.6"
              />
            )}
            <HaloText x={cx + (unitAngle > 90 ? 10 : 32)} y={cy - 18} fill="#b45309" fontSize={10}>
              α = {unitAngle}°
            </HaloText>

            {/* Point M */}
            <circle cx={mx} cy={my} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
            <HaloText
              x={mx + (cosVal < 0 ? -10 : 10)}
              y={my - 8}
              textAnchor={cosVal < 0 ? 'end' : 'start'}
              fill="#b91c1c"
              fontSize={10.5}
            >
              M(x<tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">; y</tspan><tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">)</tspan>
            </HaloText>

            {/* Coordinate values */}
            <HaloText x={mx} y={cy + 16} textAnchor="middle" fill="#dc2626" fontSize={9.5}>
              cos α = {cosVal.toFixed(2)}
            </HaloText>
            <HaloText x={cx + (cosVal < 0 ? 8 : -8)} y={my + 4} textAnchor={cosVal < 0 ? 'start' : 'end'} fill="#047857" fontSize={9.5}>
              sin α = {sinVal.toFixed(2)}
            </HaloText>
          </svg>
        </div>

        {interactive && !compact && showControls && (
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-700">
              <span>Chọn góc α (0° đến 180°):</span>
              <div className="flex items-center gap-1">
                {[30, 45, 60, 120, 135, 150].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setUnitAngle(deg)}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold cursor-pointer transition ${
                      unitAngle === deg ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
            <input
              type="range"
              min="15"
              max="165"
              step="15"
              value={unitAngle}
              onChange={(e) => setUnitAngle(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        )}
      </div>
    );
  };

  // --- 6. SQUARE VECTOR (HÌNH VUÔNG CHUẨN 1:1 — đã sửa từ hình chữ nhật!) ---
  const renderSquareVector = () => {
    const x0 = 100, y0 = 42, s = 148; // EXACT 148x148 SQUARE!
    const x1 = x0 + s, y1 = y0 + s;
    const ox = x0 + s / 2, oy = y0 + s / 2;

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 232" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Exact 1:1 Square ABCD */}
            <rect x={x0} y={y0} width={s} height={s} fill="rgba(37, 99, 235, 0.05)" stroke="#94a3b8" strokeWidth="1.5" />

            {/* Right angle at A & C, and perpendicular diagonals at O */}
            <path d={rightAnglePath(x0, y0, 1, 0, 0, 1, 12)} fill="none" stroke="#64748b" strokeWidth="1.3" />
            <path d={rightAnglePath(x1, y1, -1, 0, 0, -1, 12)} fill="none" stroke="#64748b" strokeWidth="1.3" />
            <path
              d={rightAnglePath(ox, oy, Math.SQRT1_2, -Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, 10)}
              fill="none"
              stroke="#64748b"
              strokeWidth="1.2"
            />

            {/* Equal side ticks on all 4 sides */}
            <path d={segmentTicks(x0, y0, x1, y0, 1)} stroke="#2563eb" strokeWidth="1.5" />
            <path d={segmentTicks(x1, y0, x1, y1, 1)} stroke="#64748b" strokeWidth="1.5" />
            <path d={segmentTicks(x0, y1, x1, y1, 1)} stroke="#64748b" strokeWidth="1.5" />
            <path d={segmentTicks(x0, y0, x0, y1, 1)} stroke="#d97706" strokeWidth="1.5" />

            {/* Diagonal BD (dashed) */}
            <line x1={x1} y1={y0} x2={x0} y2={y1} stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />

            {/* Vectors AB, AD, AC */}
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y0} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={x0} y1={y0} x2={x0} y2={y1 - 3} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y1 - 3} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />

            {/* Center O */}
            <circle cx={ox} cy={oy} r="3.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.2" />
            <HaloText x={ox + 10} y={oy - 8} fill="#4f46e5" fontSize={11}>O</HaloText>

            {/* Vertices */}
            {[
              { x: x0, y: y0, label: 'A', lx: x0 - 14, ly: y0 - 6 },
              { x: x1, y: y0, label: 'B', lx: x1 + 10, ly: y0 - 6 },
              { x: x1, y: y1, label: 'C', lx: x1 + 10, ly: y1 + 14 },
              { x: x0, y: y1, label: 'D', lx: x0 - 14, ly: y1 + 14 },
            ].map((v) => (
              <g key={v.label}>
                <circle cx={v.x} cy={v.y} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
                <HaloText x={v.lx} y={v.ly} fontSize={12}>{v.label}</HaloText>
              </g>
            ))}

            {/* Side & Vector Labels */}
            <HaloText x={ox} y={y0 - 12} textAnchor="middle" fill="#1d4ed8" fontSize={11}>AB = a</HaloText>
            <HaloText x={x0 - 16} y={oy + 4} textAnchor="end" fill="#b45309" fontSize={11}>AD = a</HaloText>
            <HaloText x={ox} y={y1 + 20} textAnchor="middle" fill="#dc2626" fontSize={10.5}>AC = AB + AD = a√2</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 7. PARALLELOGRAM VECTOR (Quy tắc hình bình hành) ---
  const renderParallelogramVector = () => {
    const ax = 54, ay = 176;
    const bx = 214, by = 176;
    const dx = 132, dy = 52;
    const cx = bx + (dx - ax), cy = dy; // (292, 52)
    const ox = (ax + cx) / 2, oy = (ay + cy) / 2;

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 220" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="rgba(37, 99, 235, 0.05)" stroke="#94a3b8" strokeWidth="1.4" />

            {/* Equal opposite sides ticks */}
            <path d={segmentTicks(ax, ay, bx, by, 1)} stroke="#2563eb" strokeWidth="1.5" />
            <path d={segmentTicks(dx, dy, cx, cy, 1)} stroke="#64748b" strokeWidth="1.5" />
            <path d={segmentTicks(ax, ay, dx, dy, 2)} stroke="#d97706" strokeWidth="1.5" />
            <path d={segmentTicks(bx, by, cx, cy, 2)} stroke="#64748b" strokeWidth="1.5" />

            {/* Vectors AB, AD, AC = AB + AD, DB = AB - AD */}
            <line x1={ax} y1={ay} x2={bx - 3} y2={by} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ax} y1={ay} x2={dx - 2} y2={dy + 3} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ax} y1={ay} x2={cx - 4} y2={cy + 2} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />
            <line x1={dx} y1={dy} x2={bx - 2} y2={by - 3} stroke="#059669" strokeWidth="1.8" strokeDasharray="5 3" markerEnd={`url(#arr-emerald-${uid})`} />

            {/* Center O */}
            <circle cx={ox} cy={oy} r="3.5" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.2" />
            <HaloText x={ox + 9} y={oy + 12} fill="#4f46e5" fontSize={11}>O</HaloText>

            {/* Vertices */}
            {[
              { x: ax, y: ay, label: 'A', lx: ax - 14, ly: ay + 12 },
              { x: bx, y: by, label: 'B', lx: bx + 8, ly: by + 12 },
              { x: cx, y: cy, label: 'C', lx: cx + 8, ly: cy - 4 },
              { x: dx, y: dy, label: 'D', lx: dx - 14, ly: dy - 4 },
            ].map((v) => (
              <g key={v.label}>
                <circle cx={v.x} cy={v.y} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
                <HaloText x={v.lx} y={v.ly} fontSize={12}>{v.label}</HaloText>
              </g>
            ))}

            <HaloText x={(ax + bx) / 2} y={ay + 18} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>AB</HaloText>
            <HaloText x={(ax + dx) / 2 - 14} y={(ay + dy) / 2} textAnchor="end" fill="#b45309" fontSize={10.5}>AD</HaloText>
            <HaloText x={ox + 26} y={oy - 22} fill="#dc2626" fontSize={10.5}>AC = AB + AD</HaloText>
            <HaloText x={ox + 24} y={oy + 38} fill="#047857" fontSize={10}>DB = AB − AD</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 8. TRIANGLE VECTOR (Trung điểm M & Trọng tâm G chính xác tỉ lệ 2:1) ---
  const renderTriangleVector = () => {
    const ax = 175, ay = 34;
    const bx = 54, by = 192;
    const cx = 310, cy = 192;
    const mx = (bx + cx) / 2, my = (by + cy) / 2; // Midpoint M of BC
    const gx = (ax + bx + cx) / 3, gy = (ay + by + cy) / 3; // Exact centroid G

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 226" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} fill="rgba(37, 99, 235, 0.06)" stroke="#2563eb" strokeWidth="2" strokeLinejoin="round" />

            {/* Equal ticks MB = MC */}
            <path d={segmentTicks(bx, by, mx, my, 1)} stroke="#2563eb" strokeWidth="1.6" />
            <path d={segmentTicks(mx, my, cx, cy, 1)} stroke="#2563eb" strokeWidth="1.6" />

            {/* Median AM */}
            <line x1={ax} y1={ay} x2={mx} y2={my - 3} stroke="#d97706" strokeWidth="2" strokeDasharray="5 3" markerEnd={`url(#arr-amber-${uid})`} />

            {/* Vectors GA, GB, GC */}
            <line x1={gx} y1={gy} x2={ax} y2={ay + 5} stroke="#dc2626" strokeWidth="2" markerEnd={`url(#arr-rose-${uid})`} />
            <line x1={gx} y1={gy} x2={bx + 5} y2={by - 3} stroke="#dc2626" strokeWidth="2" markerEnd={`url(#arr-rose-${uid})`} />
            <line x1={gx} y1={gy} x2={cx - 5} y2={cy - 3} stroke="#dc2626" strokeWidth="2" markerEnd={`url(#arr-rose-${uid})`} />

            {/* Centroid G and Midpoint M */}
            <circle cx={mx} cy={my} r="4" fill="#d97706" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={mx} y={my + 18} textAnchor="middle" fill="#b45309" fontSize={11.5}>M (Trung điểm BC)</HaloText>

            <circle cx={gx} cy={gy} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={gx + 10} y={gy + 2} fill="#b91c1c" fontSize={12}>G</HaloText>
            <HaloText x={gx + 10} y={gy - 30} fill="#b45309" fontSize={9.5}>AG = 2/3 AM</HaloText>

            {/* Vertices */}
            <circle cx={ax} cy={ay} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax} y={ay - 10} textAnchor="middle" fontSize={12}>A</HaloText>

            <circle cx={bx} cy={by} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx - 12} y={by + 6} textAnchor="end" fontSize={12}>B</HaloText>

            <circle cx={cx} cy={cy} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={cx + 10} y={cy + 6} fontSize={12}>C</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 9. EQUILATERAL TRIANGLE VECTOR (TAM GIÁC ĐỀU CHUẨN h = a√3/2!) ---
  const renderEquilateralVector = () => {
    const side = 158;
    const h = (side * Math.sqrt(3)) / 2; // EXACT 60° equilateral triangle
    const bx = 96, by = 172;
    const cx = bx + side, cy = by;
    const ax = bx + side / 2, ay = by - h;

    const angAB = Math.atan2(by - ay, bx - ax);
    const angAC = Math.atan2(cy - ay, cx - ax);
    const extDx = -22;
    const extDy = 22 * Math.sqrt(3); // Strictly collinear with vector AB!

    return (
      <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
        <svg viewBox="0 0 360 224" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
          {renderDefs()}

          <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} fill="rgba(37, 99, 235, 0.07)" stroke="#94a3b8" strokeWidth="1.4" />

          {/* Equal side ticks */}
          <path d={segmentTicks(ax, ay, bx, by, 1)} stroke="#2563eb" strokeWidth="1.6" />
          <path d={segmentTicks(ax, ay, cx, cy, 1)} stroke="#d97706" strokeWidth="1.6" />
          <path d={segmentTicks(bx, by, cx, cy, 1)} stroke="#059669" strokeWidth="1.6" />

          {/* Vectors AB, AC, BC */}
          <line x1={ax} y1={ay} x2={bx + 2} y2={by - 3} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={ax} y1={ay} x2={cx - 2} y2={cy - 3} stroke="#d97706" strokeWidth="2.5" markerEnd={`url(#arr-amber-${uid})`} />
          <line x1={bx} y1={by} x2={cx - 3} y2={cy} stroke="#059669" strokeWidth="2.5" markerEnd={`url(#arr-emerald-${uid})`} />

          {/* Exact collinear extension of AB past B to illustrate angle (AB, BC) = 120° */}
          <line x1={bx} y1={by} x2={bx + extDx} y2={by + extDy} stroke="#2563eb" strokeWidth="1.5" strokeDasharray="4 3" />
          <path
            d={arcPath(bx, by, 22, 0, angAB, 1)}
            fill="rgba(220, 38, 38, 0.14)"
            stroke="#dc2626"
            strokeWidth="1.6"
          />
          <HaloText x={bx + 12} y={by + 28} fill="#dc2626" fontSize={9.5}>120°</HaloText>

          {/* Exact 60° angle arc at A */}
          <path d={arcPath(ax, ay, 24, angAC, angAB, 1)} fill="rgba(217, 119, 6, 0.16)" stroke="#d97706" strokeWidth="1.6" />
          <HaloText x={ax} y={ay + 40} textAnchor="middle" fill="#b45309" fontSize={10.5}>60°</HaloText>

          {/* Vertices */}
          <circle cx={ax} cy={ay} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
          <HaloText x={ax} y={ay - 10} textAnchor="middle" fontSize={12}>A</HaloText>

          <circle cx={bx} cy={by} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
          <HaloText x={bx - 12} y={by + 4} textAnchor="end" fontSize={12}>B</HaloText>

          <circle cx={cx} cy={cy} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
          <HaloText x={cx + 10} y={cy + 4} fontSize={12}>C</HaloText>

          <HaloText x={(ax + bx) / 2 - 14} y={(ay + by) / 2} textAnchor="end" fill="#1d4ed8" fontSize={11} fontStyle="italic">a</HaloText>
          <HaloText x={(ax + cx) / 2 + 12} y={(ay + cy) / 2} fill="#b45309" fontSize={11} fontStyle="italic">a</HaloText>
          <HaloText x={(bx + cx) / 2} y={by + 16} textAnchor="middle" fill="#047857" fontSize={11} fontStyle="italic">a</HaloText>
        </svg>
      </div>
    );
  };

  // --- 10. BALL TRAJECTORY (Quỹ đạo Parabol chính xác từng điểm!) ---
  const renderBallTrajectory = () => {
    // h(t) = -5t^2 + 10t + 2; t in [0, 2.25], h in [0, 8]
    const ox = 48;
    const oy = 188;
    const scaleX = 115; // 1s = 115px -> t=2.183 -> x=299
    const scaleY = 20;  // 1m = 20px -> h=7 -> y=48
    const mapX = (t: number) => ox + t * scaleX;
    const mapY = (h: number) => oy - h * scaleY;

    const tLand = (5 + Math.sqrt(35)) / 5; // 2.1832s
    const pts: string[] = [];
    for (let t = 0; t <= tLand; t += 0.04) {
      const h = -5 * t * t + 10 * t + 2;
      pts.push(`${mapX(t).toFixed(1)},${mapY(Math.max(0, h)).toFixed(1)}`);
    }
    pts.push(`${mapX(tLand).toFixed(1)},${mapY(0).toFixed(1)}`);

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 370 226" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="370" height="226" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="28" y1={oy} x2="348" y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="208" x2={ox} y2="18" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={348} y={oy - 8} textAnchor="end" fontSize={10.5} fontStyle="italic">t (giây)</HaloText>
            <HaloText x={ox + 8} y={24} fontSize={10.5} fontStyle="italic">h (mét)</HaloText>
            <HaloText x={ox - 10} y={oy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Exact sampled trajectory curve */}
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.8" points={pts.join(' ')} strokeLinecap="round" />

            {/* Launch point (0, 2) */}
            <circle cx={mapX(0)} cy={mapY(2)} r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mapX(0) + 9} y={mapY(2) + 4} fill="#b45309" fontSize={10}>h<tspan dy="3" fontSize="8">0</tspan><tspan dy="-3"> = 2 m</tspan></HaloText>

            {/* Peak (1, 7) */}
            <line x1={mapX(1)} y1={mapY(7)} x2={mapX(1)} y2={oy} stroke="#dc2626" strokeWidth="1.4" strokeDasharray="4 3" />
            <line x1={ox} y1={mapY(7)} x2={mapX(1)} y2={mapY(7)} stroke="#dc2626" strokeWidth="1.4" strokeDasharray="4 3" />
            <circle cx={mapX(1)} cy={mapY(7)} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
            <HaloText x={mapX(1) + 10} y={mapY(7) - 4} fill="#b91c1c" fontSize={10.5}>Đỉnh I(1; 7) — h<tspan dy="3" fontSize="8">max</tspan><tspan dy="-3"> = 7 m</tspan></HaloText>
            <HaloText x={mapX(1)} y={oy + 15} textAnchor="middle" fill="#b91c1c" fontSize={10}>1</HaloText>
            <HaloText x={ox - 8} y={mapY(7) + 4} textAnchor="end" fill="#b91c1c" fontSize={10}>7</HaloText>

            {/* Ground landing (2.18, 0) */}
            <circle cx={mapX(tLand)} cy={oy} r="4.5" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mapX(tLand)} y={oy + 16} textAnchor="middle" fill="#047857" fontSize={10}>t ≈ 2,18 s</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 11. SIGN CHART (Bảng xét dấu tam thức bậc hai chuẩn SGK + đồ thị minh họa) ---
  const renderSignChart = () => {
    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 380 175" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Sign Table Frame */}
            <rect x="16" y="16" width="348" height="72" rx="8" fill="#ffffff" stroke="#94a3b8" strokeWidth="1.4" />
            <line x1="16" y1="50" x2="364" y2="50" stroke="#94a3b8" strokeWidth="1.4" />
            <line x1="78" y1="16" x2="78" y2="88" stroke="#94a3b8" strokeWidth="1.4" />

            {/* Row headers */}
            <HaloText x={47} y={37} textAnchor="middle" fontStyle="italic" fontSize={12}>x</HaloText>
            <HaloText x={47} y={73} textAnchor="middle" fontStyle="italic" fontSize={12}>f(x)</HaloText>

            {/* x row values */}
            <HaloText x={98} y={37} textAnchor="middle" fill="#475569" fontSize={11}>-∞</HaloText>
            <HaloText x={176} y={37} textAnchor="middle" fill="#b45309" fontSize={12}>2</HaloText>
            <HaloText x={266} y={37} textAnchor="middle" fill="#b45309" fontSize={12}>3</HaloText>
            <HaloText x={346} y={37} textAnchor="middle" fill="#475569" fontSize={11}>+∞</HaloText>

            {/* Shaded sign regions in f(x) row */}
            <rect x="79" y="51" width="97" height="36" fill="rgba(220, 38, 38, 0.08)" />
            <rect x="176" y="51" width="90" height="36" fill="rgba(5, 150, 105, 0.14)" />
            <rect x="266" y="51" width="97" height="36" fill="rgba(220, 38, 38, 0.08)" />

            {/* Zero vertical dividers */}
            <line x1="176" y1="50" x2="176" y2="88" stroke="#d97706" strokeWidth="1.3" />
            <line x1="266" y1="50" x2="266" y2="88" stroke="#d97706" strokeWidth="1.3" />
            <HaloText x={176} y={73} textAnchor="middle" fill="#b45309" fontSize={12}>0</HaloText>
            <HaloText x={266} y={73} textAnchor="middle" fill="#b45309" fontSize={12}>0</HaloText>

            {/* Signs */}
            <HaloText x={128} y={74} textAnchor="middle" fill="#dc2626" fontSize={18}>−</HaloText>
            <HaloText x={221} y={74} textAnchor="middle" fill="#059669" fontSize={18}>+</HaloText>
            <HaloText x={314} y={74} textAnchor="middle" fill="#dc2626" fontSize={18}>−</HaloText>

            {/* Mini downward parabola passing EXACTLY through roots (176, 136) and (266, 136) */}
            <line x1="78" y1="136" x2="360" y2="136" stroke="#334155" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
            {(() => {
              const pts: string[] = [];
              for (let x = 148; x <= 294; x += 3) {
                const t = (x - 221) / 45;
                const y = 110 + 26 * t * t;
                if (y <= 170) pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
              }
              return <polyline fill="none" stroke="#2563eb" strokeWidth="2.2" points={pts.join(' ')} />;
            })()}
            <circle cx="176" cy="136" r="4" fill="#d97706" stroke="#ffffff" strokeWidth="1.3" />
            <circle cx="266" cy="136" r="4" fill="#d97706" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={176} y={152} textAnchor="middle" fill="#b45309" fontSize={10}>2</HaloText>
            <HaloText x={266} y={152} textAnchor="middle" fill="#b45309" fontSize={10}>3</HaloText>
            <HaloText x={221} y={125} textAnchor="middle" fill="#047857" fontSize={10}>f(x) &gt; 0</HaloText>
            <HaloText x={36} y={140} fill="#475569" fontSize={9.5}>a &lt; 0</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 12. LINE IN PLANE (Đường thẳng, VTPT & Khoảng cách chính xác vuông góc!) ---
  const renderLinePlane = () => {
    // Coordinate system: O(68, 176), 1 unit = 32px
    const ox = 68, oy = 176, sc = 32;
    const mx = (x: number) => ox + x * sc;
    const my = (y: number) => oy - y * sc;

    // Exact line d: 3x + 4y - 12 = 0 (passes through A(4;0) and B(0;3))
    // Point M(4; 4). Exact foot H of perpendicular from M onto d:
    // t = (3*4 + 4*4 - 12) / (3^2 + 4^2) = 16 / 25 = 0.64
    // H = (4 - 3*0.64, 4 - 4*0.64) = (2.08, 1.44)
    const M = { x: 4, y: 4 };
    const H = { x: 2.08, y: 1.44 };
    // Line endpoints in math coords: x = -1 -> y = 3.75; x = 6 -> y = -1.5
    const P1 = { x: -1, y: 3.75 };
    const P2 = { x: 5.5, y: -1.125 };

    // Unit vector along line d in SVG coords: from P1 to P2
    const ldx = mx(P2.x) - mx(P1.x);
    const ldy = my(P2.y) - my(P1.y);
    const lLen = Math.hypot(ldx, ldy);
    const ulx = ldx / lLen, uly = ldy / lLen;
    // Unit vector from H to M in SVG coords
    const hdx = mx(M.x) - mx(H.x);
    const hdy = my(M.y) - my(H.y);
    const hLen = Math.hypot(hdx, hdy);
    const uhx = hdx / hLen, uhy = hdy / hLen;

    // Normal vector anchored at point K(0.8, 2.4) on d -> direction (3/5, 4/5) scaled 1.4 units
    const K = { x: 0.8, y: 2.4 };
    const Kn = { x: K.x + 1.15 * 0.6, y: K.y + 1.15 * 0.8 };

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 225" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="225" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="20" y1={oy} x2="344" y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="212" x2={ox} y2="16" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={ox + 8} y={22} fontStyle="italic">y</HaloText>
            <HaloText x={ox - 12} y={oy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Line d: 3x + 4y - 12 = 0 */}
            <line x1={mx(P1.x)} y1={my(P1.y)} x2={mx(P2.x)} y2={my(P2.y)} stroke="#2563eb" strokeWidth="2.5" />
            <HaloText x={346} y={my(-0.4) - 8} textAnchor="end" fill="#1d4ed8" fontSize={10.5}>d: ax + by + c = 0</HaloText>

            {/* Exact perpendicular normal vector n = (a; b) */}
            <line x1={mx(K.x)} y1={my(K.y)} x2={mx(Kn.x)} y2={my(Kn.y)} stroke="#059669" strokeWidth="2.4" markerEnd={`url(#arr-emerald-${uid})`} />
            <path d={rightAnglePath(mx(K.x), my(K.y), ulx, uly, uhx, uhy, 9)} fill="none" stroke="#059669" strokeWidth="1.2" />
            <HaloText x={mx(Kn.x) + 6} y={my(Kn.y) + 2} fill="#047857" fontSize={10.5}>n = (a; b)</HaloText>

            {/* Exact perpendicular distance MH */}
            <line x1={mx(M.x)} y1={my(M.y)} x2={mx(H.x)} y2={my(H.y)} stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
            <path d={rightAnglePath(mx(H.x), my(H.y), ulx, uly, uhx, uhy, 11)} fill="none" stroke="#dc2626" strokeWidth="1.4" />

            <circle cx={mx(H.x)} cy={my(H.y)} r="3.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.2" />
            <HaloText x={mx(H.x) - 14} y={my(H.y) + 12} fill="#b91c1c" fontSize={11}>H</HaloText>

            <circle cx={mx(M.x)} cy={my(M.y)} r="4.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mx(M.x) + 8} y={my(M.y) + 4} fill="#b45309" fontSize={11}>M(x<tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">; y</tspan><tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">)</tspan></HaloText>

            <HaloText x={(mx(M.x) + mx(H.x)) / 2 + 12} y={(my(M.y) + my(H.y)) / 2 + 8} fill="#dc2626" fontSize={10.5}>d(M, d) = MH</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 13. CIRCLE & TANGENT IN PLANE (Đường tròn & Tiếp tuyến vuông góc chuẩn) ---
  const renderCirclePlane = () => {
    const ox = 74, oy = 180;
    const ix = 172, iy = 114, r = 64;
    // Point M at angle 40° (above right): unit radial vector uR = (cos 40°, -sin 40°)
    const theta = (40 * Math.PI) / 180;
    const urx = Math.cos(theta), ury = -Math.sin(theta);
    // Tangent unit vector perpendicular to uR: uT = (sin 40°, cos 40°)
    const utx = Math.sin(theta), uty = Math.cos(theta);

    const mx = ix + r * urx;
    const my = iy + r * ury;

    // Tangent endpoints through M
    const t1x = mx - 76 * utx, t1y = my - 76 * uty;
    const t2x = mx + 92 * utx, t2y = my + 92 * uty;

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 226" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="226" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="20" y1={oy} x2="344" y2={oy} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="212" x2={ox} y2="16" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={ox + 8} y={22} fontStyle="italic">y</HaloText>
            <HaloText x={ox - 12} y={oy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Circle (C) */}
            <circle cx={ix} cy={iy} r={r} fill="rgba(37, 99, 235, 0.08)" stroke="#2563eb" strokeWidth="2.4" />
            <HaloText x={ix - r - 6} y={iy - 36} textAnchor="end" fill="#1d4ed8" fontSize={11}>(C)</HaloText>

            {/* Radius IM */}
            <line x1={ix} y1={iy} x2={mx} y2={my} stroke="#d97706" strokeWidth="2.2" />
            <HaloText x={(ix + mx) / 2 - 4} y={(iy + my) / 2 - 8} fill="#b45309" fontSize={11} fontStyle="italic">R</HaloText>

            {/* Exact perpendicular tangent line Δ at M */}
            <line x1={t1x} y1={t1y} x2={t2x} y2={t2y} stroke="#dc2626" strokeWidth="2.4" />
            <HaloText x={t2x - 6} y={t2y + 16} textAnchor="end" fill="#dc2626" fontSize={10.5}>Tiếp tuyến Δ</HaloText>

            {/* Exact rotated right-angle square inside corner between MI and Δ */}
            <path d={rightAnglePath(mx, my, -urx, -ury, utx, uty, 11)} fill="none" stroke="#dc2626" strokeWidth="1.4" />

            {/* Center I and point M */}
            <circle cx={ix} cy={iy} r="4" fill="#d97706" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ix - 6} y={iy + 17} textAnchor="middle" fill="#b45309" fontSize={11}>I(a; b)</HaloText>

            <circle cx={mx} cy={my} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mx + 12} y={my - 4} fill="#b91c1c" fontSize={11}>M(x<tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">; y</tspan><tspan dy="3" fontSize="8">0</tspan><tspan dy="-3">)</tspan></HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 14. SATELLITE PARABOLA (Chảo Parabol & Phản xạ quang học chuẩn tọa độ!) ---
  const renderSatelliteParabola = () => {
    // Exact equation: x^2 = 2py with x = 60, y = 20 => 2p = 180 => y = x^2 / 180, Focus F(0; 45)
    // Map x in [-70, 70] -> cx = 180, sx = 2.0 (x=±60 -> 180 ± 120)
    // Map y in [0, 55] -> oy = 194, sy = 2.8 (y=20 -> 138, y=45 -> 68)
    const cx = 180, oy = 194, sx = 2.0, sy = 2.8;
    const mx = (x: number) => cx + x * sx;
    const my = (y: number) => oy - y * sy;

    const dishPts: string[] = [];
    for (let x = -60; x <= 60; x += 2) {
      const y = (x * x) / 180;
      dishPts.push(`${mx(x).toFixed(1)},${my(y).toFixed(1)}`);
    }

    // Exact reflection points on the parabola at x = ±42 cm
    const rx = 42;
    const ry = (rx * rx) / 180; // 9.8 cm

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 224" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="224" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="24" y1={oy} x2="342" y2={oy} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="212" x2={cx} y2="14" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={342} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={cx + 8} y={20} fontStyle="italic">y</HaloText>
            <HaloText x={cx - 12} y={oy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Exact sampled dish curve */}
            <polyline fill="rgba(37, 99, 235, 0.08)" stroke="#2563eb" strokeWidth="3" points={dishPts.join(' ')} strokeLinecap="round" />

            {/* Mouth diameter d = 120 cm at y = 20 */}
            <line x1={mx(-60)} y1={my(20)} x2={mx(60)} y2={my(20)} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <HaloText x={mx(-56)} y={my(20) - 7} fill="#b45309" fontSize={10}>Miệng chảo d = 120 cm</HaloText>

            {/* Depth h = 20 cm */}
            <line x1={cx} y1={my(20)} x2={cx} y2={oy} stroke="#dc2626" strokeWidth="2" />
            <HaloText x={cx + 7} y={(my(20) + oy) / 2 + 4} fill="#dc2626" fontSize={9.5}>h = 20 cm</HaloText>

            {/* Incoming parallel vertical rays hitting exact curve points (±42, 9.8) and reflecting to F(0, 45) */}
            {[-rx, rx].map((xVal) => (
              <g key={xVal}>
                <line x1={mx(xVal)} y1="22" x2={mx(xVal)} y2={my(ry) - 3} stroke="#059669" strokeWidth="1.6" strokeDasharray="4 2" markerEnd={`url(#arr-emerald-${uid})`} />
                <line x1={mx(xVal)} y1={my(ry)} x2={cx + (xVal > 0 ? 5 : -5)} y2={my(45) + 3} stroke="#059669" strokeWidth="1.8" markerEnd={`url(#arr-emerald-${uid})`} />
                <circle cx={mx(xVal)} cy={my(ry)} r="3" fill="#059669" />
              </g>
            ))}

            {/* Focus F(0; 45) */}
            <circle cx={cx} cy={my(45)} r="5.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.6" />
            <HaloText x={cx + 10} y={my(45) - 6} fill="#b91c1c" fontSize={10.5}>F(0; 45) — Đầu thu sóng</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 15. TREE DIAGRAM (Sơ đồ cây xác suất rõ nét, có xác suất nhánh) ---
  const renderTreeDiagram = () => {
    const outcomes = ['SSS', 'SSN', 'SNS', 'SNN', 'NSS', 'NSN', 'NNS', 'NNN'];
    const leafY = [24, 52, 80, 108, 136, 164, 192, 220];
    const l2Y = [38, 94, 150, 206];
    const l1Y = [66, 178];

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 380 242" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Column headers */}
            <HaloText x={106} y={14} textAnchor="middle" fill="#64748b" fontSize={9}>Lần 1</HaloText>
            <HaloText x={190} y={14} textAnchor="middle" fill="#64748b" fontSize={9}>Lần 2</HaloText>
            <HaloText x={274} y={14} textAnchor="middle" fill="#64748b" fontSize={9}>Lần 3</HaloText>
            <HaloText x={330} y={14} textAnchor="middle" fill="#047857" fontSize={9}>Kết quả</HaloText>

            {/* Root -> L1 */}
            {l1Y.map((y, idx) => (
              <g key={`l1-${idx}`}>
                <line x1="28" y1="122" x2="106" y2={y} stroke="#2563eb" strokeWidth="1.8" />
                <circle cx="106" cy={y} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="1.2" />
                <HaloText x={106} y={y + (idx === 0 ? -9 : 16)} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>
                  {idx === 0 ? 'S' : 'N'}
                </HaloText>
              </g>
            ))}

            {/* L1 -> L2 */}
            {l2Y.map((y, idx) => {
              const py = l1Y[idx < 2 ? 0 : 1];
              return (
                <g key={`l2-${idx}`}>
                  <line x1="106" y1={py} x2="190" y2={y} stroke="#d97706" strokeWidth="1.5" />
                  <circle cx="190" cy={y} r="3.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.2" />
                  <HaloText x={190} y={y + (idx % 2 === 0 ? -8 : 15)} textAnchor="middle" fill="#b45309" fontSize={9.5}>
                    {idx % 2 === 0 ? 'S' : 'N'}
                  </HaloText>
                </g>
              );
            })}

            {/* L2 -> L3 */}
            {leafY.map((y, idx) => {
              const py = l2Y[Math.floor(idx / 2)];
              const code = outcomes[idx];
              const isFav = ['SSS', 'SSN', 'SNS', 'NSS'].includes(code);
              return (
                <g key={code}>
                  <line x1="190" y1={py} x2="274" y2={y} stroke={isFav ? '#059669' : '#94a3b8'} strokeWidth={isFav ? 1.8 : 1.2} />
                  <circle cx="274" cy={y} r="3.5" fill={isFav ? '#059669' : '#94a3b8'} />
                  <HaloText x={286} y={y + 4} fill={isFav ? '#047857' : '#64748b'} fontSize={10} fontWeight={isFav ? 800 : 600}>
                    {code} {isFav ? '✓' : ''}
                  </HaloText>
                </g>
              );
            })}

            {/* Root dot */}
            <circle cx="28" cy="122" r="5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
          </svg>
        </div>
      </div>
    );
  };

  // --- 16. CONICS (Elip, Hypebol, Parabol vẽ chuẩn phương trình chính tắc!) ---
  const renderConics = () => {
    const cx = 180, cy = 110;

    // Exact Ellipse: a = 96, b = 56 => c = sqrt(96^2 - 56^2) = 77.97
    const ea = 96, eb = 56, ec = Math.sqrt(ea * ea - eb * eb);
    const eMx = cx + ea * Math.cos(Math.PI / 3);
    const eMy = cy - eb * Math.sin(Math.PI / 3);

    // Exact Hyperbola: a = 42, b = 34 => c = sqrt(42^2 + 34^2) = 54.04
    const ha = 42, hb = 34, hc = Math.sqrt(ha * ha + hb * hb);
    const rightBranch: string[] = [];
    const leftBranch: string[] = [];
    for (let t = -1.65; t <= 1.65; t += 0.08) {
      const dx = ha * Math.cosh(t);
      const dy = hb * Math.sinh(t);
      if (dx <= 145 && Math.abs(dy) <= 92) {
        rightBranch.push(`${(cx + dx).toFixed(1)},${(cy - dy).toFixed(1)}`);
        leftBranch.push(`${(cx - dx).toFixed(1)},${(cy - dy).toFixed(1)}`);
      }
    }

    // Exact Parabola: y^2 = 2px with p = 56 => F(28, 0), directrix x = -28
    const p = 56;
    const paraPts: string[] = [];
    for (let y = -86; y <= 86; y += 3) {
      const x = (y * y) / (2 * p);
      if (x <= 145) {
        paraPts.push(`${(cx + x).toFixed(1)},${(cy - y).toFixed(1)}`);
      }
    }
    const pMy = 56;
    const pMx = (pMy * pMy) / (2 * p); // 28

    return (
      <div className="space-y-3">
        {interactive && !compact && showControls && (
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
            {[
              { id: 'ellipse', label: 'Elip (E)' },
              { id: 'hyperbola', label: 'Hypebol (H)' },
              { id: 'parabola', label: 'Parabol (P)' },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setConicType(c.id as 'ellipse' | 'hyperbola' | 'parabola')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  conicType === c.id ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 220" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="220" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="16" y1={cy} x2="344" y2={cy} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="206" x2={cx} y2="14" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={cy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={cx + 8} y={20} fontStyle="italic">y</HaloText>
            <HaloText x={cx - 12} y={cy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {conicType === 'ellipse' && (
              <>
                <ellipse cx={cx} cy={cy} rx={ea} ry={eb} fill="rgba(37, 99, 235, 0.08)" stroke="#2563eb" strokeWidth="2.4" />
                <line x1={cx - ec} y1={cy} x2={eMx} y2={eMy} stroke="#059669" strokeWidth="1.6" strokeDasharray="4 2" />
                <line x1={cx + ec} y1={cy} x2={eMx} y2={eMy} stroke="#059669" strokeWidth="1.6" strokeDasharray="4 2" />
                <circle cx={eMx} cy={eMy} r="4" fill="#059669" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={eMx + 6} y={eMy - 6} fill="#047857" fontSize={10.5}>M</HaloText>

                <circle cx={cx - ec} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx - ec} y={cy + 16} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F<tspan dy="3" fontSize="7.5">1</tspan><tspan dy="-3">(-c;0)</tspan></HaloText>
                <circle cx={cx + ec} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx + ec} y={cy + 16} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F<tspan dy="3" fontSize="7.5">2</tspan><tspan dy="-3">(c;0)</tspan></HaloText>

                <HaloText x={cx - ea - 6} y={cy - 7} textAnchor="end" fill="#1d4ed8" fontSize={9.5}>A<tspan dy="3" fontSize="7.5">1</tspan><tspan dy="-3">(-a;0)</tspan></HaloText>
                <HaloText x={cx + ea + 6} y={cy - 7} fill="#1d4ed8" fontSize={9.5}>A<tspan dy="3" fontSize="7.5">2</tspan><tspan dy="-3">(a;0)</tspan></HaloText>
                <HaloText x={cx - 8} y={cy - eb - 6} textAnchor="end" fill="#1d4ed8" fontSize={9.5}>B<tspan dy="3" fontSize="7.5">2</tspan><tspan dy="-3">(0;b)</tspan></HaloText>
              </>
            )}

            {conicType === 'hyperbola' && (
              <>
                {/* Exact asymptotes y = ±(b/a)x */}
                <line x1={cx - 115} y1={cy + (115 * hb) / ha} x2={cx + 115} y2={cy - (115 * hb) / ha} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
                <line x1={cx - 115} y1={cy - (115 * hb) / ha} x2={cx + 115} y2={cy + (115 * hb) / ha} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />

                <polyline fill="none" stroke="#d97706" strokeWidth="2.6" points={leftBranch.join(' ')} />
                <polyline fill="none" stroke="#d97706" strokeWidth="2.6" points={rightBranch.join(' ')} />

                <circle cx={cx - ha} cy={cy} r="3.5" fill="#2563eb" />
                <HaloText x={cx - ha + 4} y={cy - 8} fill="#1d4ed8" fontSize={9.5}>-a</HaloText>
                <circle cx={cx + ha} cy={cy} r="3.5" fill="#2563eb" />
                <HaloText x={cx + ha - 4} y={cy - 8} textAnchor="end" fill="#1d4ed8" fontSize={9.5}>a</HaloText>

                <circle cx={cx - hc} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx - hc - 6} y={cy + 16} textAnchor="end" fill="#b91c1c" fontSize={9.5}>F<tspan dy="3" fontSize="7.5">1</tspan><tspan dy="-3">(-c;0)</tspan></HaloText>
                <circle cx={cx + hc} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx + hc + 6} y={cy + 16} fill="#b91c1c" fontSize={9.5}>F<tspan dy="3" fontSize="7.5">2</tspan><tspan dy="-3">(c;0)</tspan></HaloText>
              </>
            )}

            {conicType === 'parabola' && (
              <>
                {/* Exact directrix x = -p/2 */}
                <line x1={cx - p / 2} y1="18" x2={cx - p / 2} y2="204" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="5 3" />
                <HaloText x={cx - p / 2 - 6} y={32} textAnchor="end" fill="#dc2626" fontSize={10}>Δ: x = -p/2</HaloText>

                {/* Exact parabola passing through O(180, 110) */}
                <polyline fill="none" stroke="#059669" strokeWidth="2.6" points={paraPts.join(' ')} />

                {/* Focus F(p/2; 0) */}
                <circle cx={cx + p / 2} cy={cy} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
                <HaloText x={cx + p / 2 + 6} y={cy + 15} fill="#b91c1c" fontSize={10}>F(p/2; 0)</HaloText>

                {/* Point M showing MF = MH */}
                <line x1={cx + pMx} y1={cy - pMy} x2={cx + p / 2} y2={cy} stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 2" />
                <line x1={cx + pMx} y1={cy - pMy} x2={cx - p / 2} y2={cy - pMy} stroke="#2563eb" strokeWidth="1.6" strokeDasharray="3 2" />
                <path d={rightAnglePath(cx - p / 2, cy - pMy, 1, 0, 0, 1, 9)} fill="none" stroke="#dc2626" strokeWidth="1.2" />
                <circle cx={cx + pMx} cy={cy - pMy} r="4" fill="#059669" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx + pMx + 8} y={cy - pMy - 4} fill="#047857" fontSize={10.5}>M (MF = MH)</HaloText>
                <HaloText x={cx - p / 2 - 12} y={cy - pMy + 4} fill="#dc2626" fontSize={10}>H</HaloText>
              </>
            )}
          </svg>
        </div>
      </div>
    );
  };

  // --- 17. BOXPLOT (Biểu đồ hộp & Số đặc trưng mẫu số liệu) ---
  const renderBoxPlot = () => {
    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 175" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            {/* Main horizontal axis */}
            <line x1="24" y1="132" x2="342" y2="132" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />

            {[
              { x: 52, label: 'x_min', color: '#475569' },
              { x: 112, label: 'Q1', color: '#2563eb' },
              { x: 178, label: 'Q2 (Me)', color: '#d97706' },
              { x: 248, label: 'Q3', color: '#2563eb' },
              { x: 308, label: 'x_max', color: '#475569' },
            ].map((t) => (
              <g key={t.label}>
                <line x1={t.x} y1="127" x2={t.x} y2="137" stroke={t.color} strokeWidth="1.5" />
                <line x1={t.x} y1="100" x2={t.x} y2="127" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="2 2" />
                <HaloText x={t.x} y={152} textAnchor="middle" fill={t.color} fontSize={10}>
                  {t.label === 'x_min' ? (
                    <>x<tspan dy="3" fontSize="7.5">min</tspan></>
                  ) : t.label === 'x_max' ? (
                    <>x<tspan dy="3" fontSize="7.5">max</tspan></>
                  ) : (
                    t.label
                  )}
                </HaloText>
              </g>
            ))}

            {/* Whiskers */}
            <line x1="52" y1="78" x2="112" y2="78" stroke="#475569" strokeWidth="2" />
            <line x1="52" y1="64" x2="52" y2="92" stroke="#475569" strokeWidth="2.2" />
            <line x1="248" y1="78" x2="308" y2="78" stroke="#475569" strokeWidth="2" />
            <line x1="308" y1="64" x2="308" y2="92" stroke="#475569" strokeWidth="2.2" />

            {/* IQR Box [Q1, Q3] */}
            <rect x="112" y="56" width="136" height="44" fill="rgba(37, 99, 235, 0.14)" stroke="#2563eb" strokeWidth="2.2" rx="4" />
            {/* Median Q2 */}
            <line x1="178" y1="56" x2="178" y2="100" stroke="#d97706" strokeWidth="3" />

            {/* Bracket for ΔQ = Q3 - Q1 */}
            <path d="M 112 46 L 112 38 L 248 38 L 248 46" fill="none" stroke="#2563eb" strokeWidth="1.4" />
            <HaloText x={180} y={31} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>
              Δ<tspan dy="2" fontSize="8">Q</tspan><tspan dy="-2"> = Q</tspan><tspan dy="2" fontSize="8">3</tspan><tspan dy="-2"> − Q</tspan><tspan dy="2" fontSize="8">1</tspan><tspan dy="-2"> (50% mẫu)</tspan>
            </HaloText>

            {/* Range R indicator */}
            <HaloText x={180} y={168} textAnchor="middle" fill="#64748b" fontSize={9.5}>
              Khoảng biến thiên R = x<tspan dy="2" fontSize="7.5">max</tspan><tspan dy="-2"> − x</tspan><tspan dy="2" fontSize="7.5">min</tspan>
            </HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 18. INEQUALITY REGION (Miền nghiệm BPT bậc nhất hai ẩn 2x + y ≤ 4 chuẩn tọa độ!) ---
  const renderInequalityRegion = () => {
    // O(88, 178), scale = 32px/unit
    const ox = 88, oy = 178, sc = 32;
    const mx = (x: number) => ox + x * sc;
    const my = (y: number) => oy - y * sc;

    // Exact line d: 2x + y = 4 passes through (-0.6, 5.2), C(0, 4), B(1, 2), A(2, 0), (2.7, -1.4)
    const pTop = { x: -0.6, y: 5.2 };
    const pBot = { x: 2.6, y: -1.2 };

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 230" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="230" fill={`url(#grid-${uid})`} />

            {/* Excluded half-plane (2x + y > 4) hatched cleanly on right side of line d */}
            <polygon
              points={`${mx(pTop.x)},${my(pTop.y)} 350,10 350,220 ${mx(pBot.x)},${my(pBot.y)}`}
              fill={`url(#hatch-red-${uid})`}
              opacity="0.7"
            />
            {/* Feasible half-plane (2x + y ≤ 4) lightly tinted emerald */}
            <polygon
              points={`10,10 ${mx(pTop.x)},${my(pTop.y)} ${mx(pBot.x)},${my(pBot.y)} 10,220`}
              fill="rgba(5, 150, 105, 0.1)"
            />

            {/* Axes */}
            <line x1="16" y1={oy} x2="344" y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="216" x2={ox} y2="14" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={ox + 8} y={20} fontStyle="italic">y</HaloText>

            {/* Boundary line d: 2x + y = 4 */}
            <line x1={mx(pTop.x)} y1={my(pTop.y)} x2={mx(pBot.x)} y2={my(pBot.y)} stroke="#2563eb" strokeWidth="2.5" />
            <HaloText x={mx(1.3) + 12} y={my(1.4) - 8} fill="#1d4ed8" fontSize={10.5}>d: 2x + y = 4</HaloText>

            {/* Exact intercepts A(2; 0) and C(0; 4) and test point O(0; 0) */}
            <circle cx={mx(2)} cy={my(0)} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={mx(2) + 8} y={oy + 16} fill="#1d4ed8" fontSize={10}>A(2; 0)</HaloText>

            <circle cx={mx(0)} cy={my(4)} r="4" fill="#2563eb" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={ox - 10} y={my(4) + 4} textAnchor="end" fill="#1d4ed8" fontSize={10}>C(0; 4)</HaloText>

            <circle cx={ox} cy={oy} r="4.5" fill="#059669" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ox - 10} y={oy + 15} textAnchor="end" fill="#047857" fontSize={10}>O(0; 0) ∈ miền</HaloText>

            <HaloText x={256} y={76} textAnchor="middle" fill="#b91c1c" fontSize={10}>Bỏ (2x + y &gt; 4)</HaloText>
            <HaloText x={46} y={114} textAnchor="middle" fill="#047857" fontSize={10}>Miền nghiệm</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 19. LINEAR PROGRAMMING (Miền đa giác lồi OABC chuẩn Bài 2.9 SGK!) ---
  const renderLinearProgramming = () => {
    // Exact coordinates for Bài 2.9 SGK:
    // x >= 0, y >= 0, 2x + y <= 8, x + y <= 6
    // Vertices: O(0;0), A(4;0), B(2;4), C(0;6)
    const ox = 72, oy = 196, sc = 26;
    const mx = (x: number) => ox + x * sc;
    const my = (y: number) => oy - y * sc;

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 232" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="232" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="20" y1={oy} x2="344" y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="220" x2={ox} y2="14" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={344} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={ox + 8} y={20} fontStyle="italic">y</HaloText>

            {/* Feasible polygon O(0,0) -> A(4,0) -> B(2,4) -> C(0,6) */}
            <polygon
              points={`${mx(0)},${my(0)} ${mx(4)},${my(0)} ${mx(2)},${my(4)} ${mx(0)},${my(6)}`}
              fill="rgba(5, 150, 105, 0.2)"
              stroke="#059669"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />

            {/* Boundary d1: 2x + y = 8 through (0.5, 7) and (4.5, -1) */}
            <line x1={mx(0.5)} y1={my(7)} x2={mx(4.5)} y2={my(-1)} stroke="#2563eb" strokeWidth="1.8" />
            <HaloText x={mx(3.5)} y={my(2.2)} fill="#1d4ed8" fontSize={9.5}>2x + y = 8</HaloText>

            {/* Boundary d2: x + y = 6 through (-0.6, 6.6) and (6.6, -0.6) */}
            <line x1={mx(-0.6)} y1={my(6.6)} x2={mx(6.6)} y2={my(-0.6)} stroke="#4f46e5" strokeWidth="1.8" />
            <HaloText x={mx(4.8)} y={my(1.6) - 6} fill="#4338ca" fontSize={9.5}>x + y = 6</HaloText>

            {/* Optimal objective level line F = 3x + 2y = 14 passing through B(2; 4) */}
            <line x1={mx(0)} y1={my(7)} x2={mx(4.67)} y2={my(0)} stroke="#dc2626" strokeWidth="1.5" strokeDasharray="5 3" />

            {/* Vertices O, A, B, C */}
            {[
              { x: 0, y: 0, label: 'O(0;0)', dx: -10, dy: 15, anchor: 'end' as const, color: '#047857' },
              { x: 4, y: 0, label: 'A(4;0)', dx: 0, dy: 16, anchor: 'middle' as const, color: '#047857' },
              { x: 2, y: 4, label: 'B(2;4) ★ max', dx: 10, dy: -4, anchor: 'start' as const, color: '#dc2626' },
              { x: 0, y: 6, label: 'C(0;6)', dx: -10, dy: 4, anchor: 'end' as const, color: '#047857' },
            ].map((v) => (
              <g key={v.label}>
                <circle cx={mx(v.x)} cy={my(v.y)} r={v.x === 2 ? 5 : 4} fill={v.color} stroke="#ffffff" strokeWidth="1.4" />
                <HaloText x={mx(v.x) + v.dx} y={my(v.y) + v.dy} textAnchor={v.anchor} fill={v.color} fontSize={10}>
                  {v.label}
                </HaloText>
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  };

  // --- 20. VECTOR PLANE (Hệ trục tọa độ Oxy & Tọa độ vectơ — riêng biệt!) ---
  const renderVectorPlane = () => {
    const ox = 72, oy = 186, sc = 36;
    const mx = (x: number) => ox + x * sc;
    const my = (y: number) => oy - y * sc;

    // A(1; 1), B(5; 3.5) -> AB = (4; 2.5) or nice integers A(1; 1), B(5; 4) -> AB = (4; 3), |AB| = 5!
    const A = { x: 1, y: 1 };
    const B = { x: 5, y: 4 };

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 226" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}
            <rect width="360" height="226" fill={`url(#grid-${uid})`} />

            {/* Axes */}
            <line x1="24" y1={oy} x2="342" y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="212" x2={ox} y2="16" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={342} y={oy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
            <HaloText x={ox + 8} y={22} fontStyle="italic">y</HaloText>
            <HaloText x={ox - 12} y={oy + 14} fill="#475569" fontSize={10}>O</HaloText>

            {/* Unit basis vectors i(1;0) and j(0;1) */}
            <line x1={ox} y1={oy} x2={mx(1) - 2} y2={oy} stroke="#059669" strokeWidth="2.6" markerEnd={`url(#arr-emerald-${uid})`} />
            <HaloText x={(ox + mx(1)) / 2} y={oy + 15} textAnchor="middle" fill="#047857" fontSize={10.5} fontStyle="italic">i</HaloText>
            <line x1={ox} y1={oy} x2={ox} y2={my(1) + 2} stroke="#059669" strokeWidth="2.6" markerEnd={`url(#arr-emerald-${uid})`} />
            <HaloText x={ox - 12} y={(oy + my(1)) / 2 + 4} textAnchor="end" fill="#047857" fontSize={10.5} fontStyle="italic">j</HaloText>

            {/* Horizontal & Vertical component projections for vector AB */}
            <line x1={mx(A.x)} y1={my(A.y)} x2={mx(B.x)} y2={my(A.y)} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <line x1={mx(B.x)} y1={my(A.y)} x2={mx(B.x)} y2={my(B.y)} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d={rightAnglePath(mx(B.x), my(A.y), -1, 0, 0, -1, 10)} fill="none" stroke="#d97706" strokeWidth="1.2" />

            <HaloText x={(mx(A.x) + mx(B.x)) / 2} y={my(A.y) + 15} textAnchor="middle" fill="#b45309" fontSize={10}>
              x<tspan dy="2" fontSize="7.5">B</tspan><tspan dy="-2"> − x</tspan><tspan dy="2" fontSize="7.5">A</tspan><tspan dy="-2"> = 4</tspan>
            </HaloText>
            <HaloText x={mx(B.x) + 8} y={(my(A.y) + my(B.y)) / 2 + 4} fill="#b45309" fontSize={10}>
              y<tspan dy="2" fontSize="7.5">B</tspan><tspan dy="-2"> − y</tspan><tspan dy="2" fontSize="7.5">A</tspan><tspan dy="-2"> = 3</tspan>
            </HaloText>

            {/* Vector AB */}
            <line x1={mx(A.x)} y1={my(A.y)} x2={mx(B.x) - 3} y2={my(B.y) + 2} stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#arr-blue-${uid})`} />
            <HaloText x={(mx(A.x) + mx(B.x)) / 2 - 12} y={(my(A.y) + my(B.y)) / 2 - 10} textAnchor="end" fill="#1d4ed8" fontSize={11}>
              AB = (4; 3)
            </HaloText>

            {/* Points A and B */}
            <circle cx={mx(A.x)} cy={my(A.y)} r="4" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mx(A.x) - 8} y={my(A.y) - 6} textAnchor="end" fontSize={11}>A(1; 1)</HaloText>

            <circle cx={mx(B.x)} cy={my(B.y)} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mx(B.x) + 8} y={my(B.y) - 6} fill="#b91c1c" fontSize={11}>B(5; 4)</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  // --- 21. VECTOR RULES (Quy tắc 3 điểm cộng & trừ vectơ) ---
  const renderVectorRules = () => {
    const ax = 48, ay = 166;
    const bx = 186, by = 166;
    const cx = 294, cy = 54;

    return (
      <div className="space-y-3">
        <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
          <svg viewBox="0 0 360 212" className={`w-full ${svgMaxW} mx-auto block select-none bg-white rounded-xl border border-slate-200/80`}>
            {renderDefs()}

            <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} fill="rgba(37, 99, 235, 0.05)" />

            <line x1={ax} y1={ay} x2={bx - 3} y2={by} stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#arr-blue-${uid})`} />
            <HaloText x={(ax + bx) / 2} y={ay + 18} textAnchor="middle" fill="#1d4ed8" fontSize={11}>AB</HaloText>

            <line x1={bx} y1={by} x2={cx - 3} y2={cy + 3} stroke="#d97706" strokeWidth="2.8" markerEnd={`url(#arr-amber-${uid})`} />
            <HaloText x={(bx + cx) / 2 + 12} y={(by + cy) / 2 + 6} fill="#b45309" fontSize={11}>BC</HaloText>

            <line x1={ax} y1={ay} x2={cx - 4} y2={cy + 2} stroke="#dc2626" strokeWidth="2.8" strokeDasharray="6 3" markerEnd={`url(#arr-rose-${uid})`} />
            <HaloText x={(ax + cx) / 2 - 14} y={(ay + cy) / 2 - 10} textAnchor="end" fill="#dc2626" fontSize={11}>AC = AB + BC</HaloText>

            <circle cx={ax} cy={ay} r="4.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 12} y={ay + 6} textAnchor="end" fontSize={12}>A</HaloText>

            <circle cx={bx} cy={by} r="4.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx + 8} y={by + 16} fontSize={12}>B</HaloText>

            <circle cx={cx} cy={cy} r="4.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={cx + 10} y={cy + 2} fontSize={12}>C</HaloText>
          </svg>
        </div>
      </div>
    );
  };

  const specificExerciseNode = exerciseNumber
    ? renderSgkExerciseDiagram(exerciseNumber, questionText || '', compact)
    : null;
  const specificQuestionNode =
    !specificExerciseNode && question ? renderQuestionSpecificDiagram(question, compact) : null;

  // If a Question was passed directly and has no genuine geometric/visual diagram, don't force an unrelated generic graphic
  if (question && !specificQuestionNode) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5">
      {(title || (hasInteractiveControls && !specificExerciseNode && !specificQuestionNode)) && (
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
          {title ? (
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-xs font-bold text-slate-900 truncate">{title}</span>
            </div>
          ) : (
            <div />
          )}
          {hasInteractiveControls && !specificExerciseNode && !specificQuestionNode && (
            <button
              type="button"
              onClick={() => setShowControls((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer shrink-0"
            >
              <Sliders className="w-3 h-3" />
              <span>{showControls ? 'Ẩn điều chỉnh' : 'Điều chỉnh'}</span>
            </button>
          )}
        </div>
      )}

      {specificExerciseNode || specificQuestionNode ? (
        specificExerciseNode || specificQuestionNode
      ) : (
        <>
          {type === 'parabola' && renderParabola()}
          {type === 'number_line' && renderNumberLine()}
          {type === 'triangle_trig' && renderTriangleTrig()}
          {type === 'tower_height' && renderTowerHeight()}
          {type === 'unit_circle' && renderUnitCircle()}
          {type === 'square_vector' && renderSquareVector()}
          {type === 'parallelogram_vector' && renderParallelogramVector()}
          {type === 'triangle_vector' && renderTriangleVector()}
          {type === 'equilateral_vector' && renderEquilateralVector()}
          {type === 'ball_trajectory' && renderBallTrajectory()}
          {type === 'sign_chart' && renderSignChart()}
          {type === 'line_plane' && renderLinePlane()}
          {type === 'circle_plane' && renderCirclePlane()}
          {type === 'satellite_parabola' && renderSatelliteParabola()}
          {type === 'tree_diagram' && renderTreeDiagram()}
          {type === 'inequality_region' && renderInequalityRegion()}
          {type === 'linear_programming' && renderLinearProgramming()}
          {type === 'vector_rules' && renderVectorRules()}
          {type === 'vector_plane' && renderVectorPlane()}
          {type === 'conics' && renderConics()}
          {type === 'boxplot' && renderBoxPlot()}
        </>
      )}

      {caption && (
        <p className="text-[11px] text-slate-500 italic text-center pt-1 border-t border-slate-100">
          {caption}
        </p>
      )}
    </div>
  );
};
