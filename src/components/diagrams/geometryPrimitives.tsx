import React, { useId } from 'react';
import { MathView } from '../MathView';

// Crisp label with white halo so labels never clash with diagram lines
export const HaloText: React.FC<{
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

export function rightAnglePath(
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

export function arcPath(
  cx: number,
  cy: number,
  r: number,
  startRad: number,
  endRad: number,
  sweepFlag: 0 | 1,
  largeArc: 0 | 1 = 0
): string {
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export function segmentTicks(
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

export const SvgSharedDefs: React.FC<{ uid: string }> = ({ uid }) => (
  <defs>
    <pattern id={`grid-${uid}`} width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#e2e8f0" strokeWidth="0.75" />
    </pattern>
    <pattern id={`hatch-slate-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#cbd5e1" strokeWidth="1.4" />
    </pattern>
    <pattern id={`hatch-red-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#fca5a5" strokeWidth="1.4" />
    </pattern>
    {[
      { name: 'axis', color: '#334155' },
      { name: 'blue', color: '#2563eb' },
      { name: 'amber', color: '#d97706' },
      { name: 'rose', color: '#dc2626' },
      { name: 'emerald', color: '#059669' },
      { name: 'indigo', color: '#4f46e5' },
      { name: 'purple', color: '#7c3aed' },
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

export const DiagramFrame: React.FC<{
  compact?: boolean;
  note?: string;
  showNote?: boolean;
  children: React.ReactNode;
}> = ({ compact = false, note, showNote = false, children }) => (
  <div className="space-y-2">
    <div className="bg-slate-50 rounded-2xl p-3 border border-slate-200">
      <div className={`w-full ${compact ? 'max-w-[350px]' : 'max-w-[440px]'} mx-auto`}>
        {children}
      </div>
    </div>
    {showNote && note && (
      <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-700 leading-relaxed">
        <MathView text={note} />
      </div>
    )}
  </div>
);

/* -------------------------------------------------------------------------- */
/* 1. EXACT NUMBER LINE (Tập hợp số thực)                                     */
/* -------------------------------------------------------------------------- */
export interface IntervalSegment {
  left: number | null; // null => -∞
  right: number | null; // null => +∞
  leftClosed: boolean;
  rightClosed: boolean;
  leftLabel?: string;
  rightLabel?: string;
}

export interface NumberLineTrack {
  label: string;
  color: string;
  segments: IntervalSegment[];
  highlightFill?: boolean;
}

export const ExactNumberLineSVG: React.FC<{
  tracks: NumberLineTrack[];
  note?: string;
  compact?: boolean;
}> = ({ tracks, note, compact }) => {
  const uid = useId().replace(/:/g, '');
  const finiteVals: number[] = [];
  tracks.forEach((t) =>
    t.segments.forEach((s) => {
      if (s.left !== null) finiteVals.push(s.left);
      if (s.right !== null) finiteVals.push(s.right);
    })
  );
  const minVal = finiteVals.length ? Math.min(...finiteVals) - 2 : -5;
  const maxVal = finiteVals.length ? Math.max(...finiteVals) + 2 : 5;
  const span = Math.max(maxVal - minVal, 2);

  const axisLeft = 126;
  const axisRight = 388;
  const mapX = (v: number) => axisLeft + 16 + ((v - minVal) / span) * (axisRight - axisLeft - 32);
  const rowH = 54;
  const height = tracks.length * rowH + 22;

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 412 ${height}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        {tracks.map((track, idx) => {
          const y = 32 + idx * rowH;
          return (
            <g key={idx}>
              <HaloText x={10} y={y + 4} fill={track.color} fontSize={9.5}>
                {track.label}
              </HaloText>
              <line
                x1={axisLeft}
                y1={y}
                x2={axisRight + 10}
                y2={y}
                stroke="#475569"
                strokeWidth="1.5"
                markerEnd={`url(#arr-axis-${uid})`}
              />
              {track.segments.map((seg, sIdx) => {
                const x1 = seg.left === null ? axisLeft : mapX(seg.left);
                const x2 = seg.right === null ? axisRight : mapX(seg.right);
                return (
                  <g key={sIdx}>
                    {track.highlightFill && (
                      <rect
                        x={x1}
                        y={y - 7}
                        width={Math.max(4, x2 - x1)}
                        height={14}
                        fill={track.color}
                        fillOpacity={0.18}
                        rx={3}
                      />
                    )}
                    <line x1={x1} y1={y} x2={x2} y2={y} stroke={track.color} strokeWidth="4" />
                    {seg.left !== null && (
                      <>
                        <circle
                          cx={x1}
                          cy={y}
                          r={4.2}
                          fill={seg.leftClosed ? track.color : '#ffffff'}
                          stroke={track.color}
                          strokeWidth="2"
                        />
                        <HaloText x={x1} y={y + 18} textAnchor="middle" fill={track.color} fontSize={9.5}>
                          {seg.leftLabel ?? String(seg.left)}
                        </HaloText>
                      </>
                    )}
                    {seg.right !== null && (
                      <>
                        <circle
                          cx={x2}
                          cy={y}
                          r={4.2}
                          fill={seg.rightClosed ? track.color : '#ffffff'}
                          stroke={track.color}
                          strokeWidth="2"
                        />
                        <HaloText x={x2} y={y + 18} textAnchor="middle" fill={track.color} fontSize={9.5}>
                          {seg.rightLabel ?? String(seg.right)}
                        </HaloText>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. EXACT LINEAR INEQUALITY / PROGRAMMING REGION (Sutherland–Hodgman)       */
/* -------------------------------------------------------------------------- */
export interface LinearConstraint {
  a: number;
  b: number;
  c: number;
  op: '<=' | '<' | '>=' | '>'; // ax + by op c
  label?: string;
  color?: string;
}

function clipPolygonHalfPlane(
  poly: [number, number][],
  a: number,
  b: number,
  c: number,
  isLe: boolean
): [number, number][] {
  if (poly.length === 0) return [];
  const inside = (p: [number, number]) => {
    const val = a * p[0] + b * p[1] - c;
    return isLe ? val <= 1e-7 : val >= -1e-7;
  };
  const intersect = (p1: [number, number], p2: [number, number]): [number, number] => {
    const v1 = a * p1[0] + b * p1[1] - c;
    const v2 = a * p2[0] + b * p2[1] - c;
    const t = v1 / (v1 - v2 || 1e-9);
    return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
  };
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const cur = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const curIn = inside(cur);
    const prevIn = inside(prev);
    if (curIn) {
      if (!prevIn) out.push(intersect(prev, cur));
      out.push(cur);
    } else if (prevIn) {
      out.push(intersect(prev, cur));
    }
  }
  return out;
}

export const ExactInequalityPlaneSVG: React.FC<{
  constraints: LinearConstraint[];
  xRange: [number, number];
  yRange: [number, number];
  vertices?: { label: string; x: number; y: number; highlight?: boolean }[];
  testPoints?: { label: string; x: number; y: number; inRegion?: boolean }[];
  note?: string;
  compact?: boolean;
}> = ({ constraints, xRange, yRange, vertices = [], testPoints = [], note, compact }) => {
  const uid = useId().replace(/:/g, '');
  const W = 380;
  const H = 260;
  const padL = 42;
  const padR = 24;
  const padT = 22;
  const padB = 32;
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;

  const mapX = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * (W - padL - padR);
  const mapY = (y: number) => H - padB - ((y - yMin) / (yMax - yMin)) * (H - padT - padB);

  let feasible: [number, number][] = [
    [xMin, yMin],
    [xMax, yMin],
    [xMax, yMax],
    [xMin, yMax],
  ];
  for (const con of constraints) {
    const isLe = con.op === '<=' || con.op === '<';
    feasible = clipPolygonHalfPlane(feasible, con.a, con.b, con.c, isLe);
  }

  const lineEndpoints = (a: number, b: number, c: number): [[number, number], [number, number]] | null => {
    const rawPts: [number, number][] = [];
    if (Math.abs(b) > 1e-8) {
      const yAtMin = (c - a * xMin) / b;
      const yAtMax = (c - a * xMax) / b;
      if (yAtMin >= yMin - 1e-6 && yAtMin <= yMax + 1e-6) rawPts.push([xMin, yAtMin]);
      if (yAtMax >= yMin - 1e-6 && yAtMax <= yMax + 1e-6) rawPts.push([xMax, yAtMax]);
    }
    if (Math.abs(a) > 1e-8) {
      const xAtMin = (c - b * yMin) / a;
      const xAtMax = (c - b * yMax) / a;
      if (xAtMin >= xMin - 1e-6 && xAtMin <= xMax + 1e-6) rawPts.push([xAtMin, yMin]);
      if (xAtMax >= xMin - 1e-6 && xAtMax <= xMax + 1e-6) rawPts.push([xAtMax, yMax]);
    }
    // Deduplicate corner intersections and pick the two farthest endpoints
    const pts: [number, number][] = [];
    for (const p of rawPts) {
      if (!pts.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-4)) {
        pts.push(p);
      }
    }
    if (pts.length < 2) return null;
    let best: [[number, number], [number, number]] = [pts[0], pts[1]];
    let maxDist = -1;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d > maxDist) {
          maxDist = d;
          best = [pts[i], pts[j]];
        }
      }
    }
    return best;
  };

  const ox = Math.min(Math.max(mapX(0), padL), W - padR);
  const oy = Math.min(Math.max(mapY(0), padT), H - padB);
  const palette = ['#2563eb', '#d97706', '#059669', '#7c3aed', '#dc2626'];

  const xTicks = [xMin, (xMin + xMax) / 2, xMax].filter((v) => Math.abs(v) > 1e-6);
  const yTicks = [yMin, (yMin + yMax) / 2, yMax].filter((v) => Math.abs(v) > 1e-6);

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        <clipPath id={`clip-ineq-${uid}`}>
          <rect x={padL} y={padT} width={W - padL - padR} height={H - padT - padB} />
        </clipPath>

        {/* Background hatched as eliminated, feasible region overlaid in clean emerald */}
        <rect x={padL} y={padT} width={W - padL - padR} height={H - padT - padB} fill={`url(#hatch-slate-${uid})`} opacity="0.55" />

        <g clipPath={`url(#clip-ineq-${uid})`}>
          {feasible.length >= 3 && (
            <polygon
              points={feasible.map(([x, y]) => `${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`).join(' ')}
              fill="#ecfdf5"
              stroke="#059669"
              strokeWidth="2"
            />
          )}

          {/* Boundary lines */}
          {constraints.map((con, idx) => {
            if ((con.a === 1 && con.b === 0 && con.c === 0) || (con.a === 0 && con.b === 1 && con.c === 0)) {
              return null;
            }
            const ep = lineEndpoints(con.a, con.b, con.c);
            if (!ep) return null;
            const col = con.color || palette[idx % palette.length];
            const strict = con.op === '<' || con.op === '>';
            return (
              <line
                key={idx}
                x1={mapX(ep[0][0])}
                y1={mapY(ep[0][1])}
                x2={mapX(ep[1][0])}
                y2={mapY(ep[1][1])}
                stroke={col}
                strokeWidth="2"
                strokeDasharray={strict ? '5 3' : undefined}
              />
            );
          })}
        </g>

        {/* Boundary line legend rendered outside clipPath so labels never crop or overlap */}
        {constraints
          .map((con, idx) => ({
            con,
            col: con.color || palette[idx % palette.length],
          }))
          .filter(
            ({ con }) =>
              Boolean(con.label) &&
              !((con.a === 1 && con.b === 0 && con.c === 0) || (con.a === 0 && con.b === 1 && con.c === 0))
          )
          .map(({ con, col }, idx) => (
            <HaloText
              key={`clbl-${idx}`}
              x={W - padR - 4}
              y={padT + 13 + idx * 13}
              textAnchor="end"
              fill={col}
              fontSize={9}
            >
              {con.label}
            </HaloText>
          ))}

        {/* Axes */}
        <line x1={padL - 8} y1={oy} x2={W - padR + 12} y2={oy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
        <line x1={ox} y1={H - padB + 8} x2={ox} y2={padT - 10} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
        <HaloText x={W - padR + 10} y={oy - 7} textAnchor="end" fontStyle="italic">x</HaloText>
        <HaloText x={ox + 8} y={padT - 2} fontStyle="italic">y</HaloText>
        <HaloText x={ox - 10} y={oy + 13} fill="#475569" fontSize={9.5}>O</HaloText>

        {xTicks.map((t, i) => (
          <g key={`xt-${i}`}>
            <line x1={mapX(t)} y1={oy - 3} x2={mapX(t)} y2={oy + 3} stroke="#64748b" strokeWidth="1" />
            <HaloText x={mapX(t)} y={oy + 14} textAnchor="middle" fill="#64748b" fontSize={8.5} fontWeight={600}>
              {Number(t.toFixed(1))}
            </HaloText>
          </g>
        ))}
        {yTicks.map((t, i) => (
          <g key={`yt-${i}`}>
            <line x1={ox - 3} y1={mapY(t)} x2={ox + 3} y2={mapY(t)} stroke="#64748b" strokeWidth="1" />
            <HaloText x={ox - 6} y={mapY(t) + 3} textAnchor="end" fill="#64748b" fontSize={8.5} fontWeight={600}>
              {Number(t.toFixed(1))}
            </HaloText>
          </g>
        ))}

        {/* Highlighted Feasible Polygon Vertices */}
        {vertices.map((v, idx) => (
          <g key={`v-${idx}`}>
            <circle
              cx={mapX(v.x)}
              cy={mapY(v.y)}
              r={v.highlight ? 5 : 3.8}
              fill={v.highlight ? '#dc2626' : '#059669'}
              stroke="#ffffff"
              strokeWidth="1.4"
            />
            <HaloText
              x={mapX(v.x) + (v.x > (xMin + xMax) / 2 ? -8 : 7)}
              y={mapY(v.y) - 7}
              textAnchor={v.x > (xMin + xMax) / 2 ? 'end' : 'start'}
              fill={v.highlight ? '#b91c1c' : '#065f46'}
              fontSize={9.5}
            >
              {v.label}
            </HaloText>
          </g>
        ))}

        {/* Test points */}
        {testPoints.map((p, idx) => (
          <g key={`tp-${idx}`}>
            <circle
              cx={mapX(p.x)}
              cy={mapY(p.y)}
              r={4}
              fill={p.inRegion ? '#059669' : '#dc2626'}
              stroke="#ffffff"
              strokeWidth="1.3"
            />
            <HaloText x={mapX(p.x) + 6} y={mapY(p.y) - 6} fill={p.inRegion ? '#047857' : '#b91c1c'} fontSize={9.5}>
              {p.label}
            </HaloText>
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. EXACT UNIT SEMICIRCLE (Góc lượng giác từ 0° đến 180°)                   */
/* -------------------------------------------------------------------------- */
export const ExactUnitCircleSVG: React.FC<{
  angles: { deg: number; label: string; color: string; showProj?: boolean }[];
  note?: string;
  compact?: boolean;
}> = ({ angles, note, compact }) => {
  const uid = useId().replace(/:/g, '');
  const cx = 185;
  const cy = 166;
  const R = 112;

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox="0 0 370 205" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        <rect width="370" height="205" fill={`url(#grid-${uid})`} />

        <line x1="28" y1={cy} x2="346" y2={cy} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
        <line x1={cx} y1="194" x2={cx} y2="16" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
        <HaloText x={346} y={cy - 8} textAnchor="end" fontStyle="italic">x</HaloText>
        <HaloText x={cx + 8} y={22} fontStyle="italic">y</HaloText>
        <HaloText x={cx - 12} y={cy + 14} fill="#475569" fontSize={10}>O</HaloText>

        <path d={`M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`} fill="rgba(37, 99, 235, 0.05)" stroke="#2563eb" strokeWidth="2.2" />
        <HaloText x={cx + R} y={cy + 15} textAnchor="middle" fill="#1d4ed8" fontSize={9.5}>1</HaloText>
        <HaloText x={cx - R} y={cy + 15} textAnchor="middle" fill="#1d4ed8" fontSize={9.5}>-1</HaloText>
        <HaloText x={cx + 10} y={cy - R - 4} fill="#1d4ed8" fontSize={9.5}>1</HaloText>

        {angles.map((item, idx) => {
          const rad = (item.deg * Math.PI) / 180;
          const cosV = Math.cos(rad);
          const sinV = Math.sin(rad);
          const mx = cx + R * cosV;
          const my = cy - R * sinV;
          const arcR = 24 + idx * 11;
          const axEnd = cx + arcR * Math.cos(-rad);
          const ayEnd = cy + arcR * Math.sin(-rad);

          return (
            <g key={idx}>
              {item.showProj !== false && (
                <>
                  <line x1={mx} y1={my} x2={mx} y2={cy} stroke={item.color} strokeWidth="1.2" strokeDasharray="4 3" />
                  <line x1={mx} y1={my} x2={cx} y2={my} stroke={item.color} strokeWidth="1.2" strokeDasharray="4 3" />
                </>
              )}
              <line x1={cx} y1={cy} x2={mx} y2={my} stroke={item.color} strokeWidth="2.2" />
              {item.deg > 0 && item.deg < 180 && (
                <path
                  d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${axEnd.toFixed(1)} ${ayEnd.toFixed(1)}`}
                  fill="none"
                  stroke={item.color}
                  strokeWidth="1.5"
                />
              )}
              <circle cx={mx} cy={my} r="4.2" fill={item.color} stroke="#ffffff" strokeWidth="1.4" />
              <HaloText
                x={mx + (cosV < 0 ? -9 : 9)}
                y={my - 7}
                textAnchor={cosV < 0 ? 'end' : 'start'}
                fill={item.color}
                fontSize={10}
              >
                {item.label}
              </HaloText>
            </g>
          );
        })}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. EXACT TRUE-TO-SCALE TRIANGLE (Law of Cosines / Sines solved!)           */
/* -------------------------------------------------------------------------- */
export interface ExactTriangleProps {
  /** Side lengths opposite A, B, C */
  a: number;
  b: number;
  c: number;
  labels?: { A?: string; B?: string; C?: string };
  sideLabels?: { a?: string; b?: string; c?: string };
  angleLabels?: { A?: string; B?: string; C?: string };
  showCircumcircle?: boolean;
  showIncircle?: boolean;
  showAltitudeA?: boolean;
  showMedianA?: boolean;
  showCentroid?: boolean;
  showEulerLine?: boolean;
  rightAt?: 'A' | 'B' | 'C';
  vectors?: { from: 'A' | 'B' | 'C' | 'M' | 'G' | 'O' | 'H'; to: 'A' | 'B' | 'C' | 'M' | 'G' | 'O' | 'H'; color: string; label?: string }[];
  extraPoints?: { label: string; bary: [number, number, number]; color?: string }[];
  note?: string;
  compact?: boolean;
}

export const ExactTriangleSVG: React.FC<ExactTriangleProps> = ({
  a,
  b,
  c,
  labels = {},
  sideLabels = {},
  angleLabels = {},
  showCircumcircle,
  showIncircle,
  showAltitudeA,
  showMedianA,
  showCentroid,
  showEulerLine,
  rightAt,
  vectors = [],
  extraPoints = [],
  note,
  compact,
}) => {
  const uid = useId().replace(/:/g, '');
  // Place B at (0,0), C at (a,0), compute exact A using Law of Cosines
  const cosB = Math.max(-0.999, Math.min(0.999, (a * a + c * c - b * b) / (2 * a * c)));
  const sinB = Math.sqrt(Math.max(0.001, 1 - cosB * cosB));
  const rawB: [number, number] = [0, 0];
  const rawC: [number, number] = [a, 0];
  const rawA: [number, number] = [c * cosB, c * sinB];

  // Circumcenter O, Incenter I, Centroid G, Orthocenter H in raw coords
  const [ax0, ay0] = rawA;
  const [bx0, by0] = rawB;
  const [cx0, cy0] = rawC;
  const D = 2 * (ax0 * (by0 - cy0) + bx0 * (cy0 - ay0) + cx0 * (ay0 - by0));
  const a2 = ax0 * ax0 + ay0 * ay0;
  const b2 = bx0 * bx0 + by0 * by0;
  const c2 = cx0 * cx0 + cy0 * cy0;
  const rawO: [number, number] = [
    (a2 * (by0 - cy0) + b2 * (cy0 - ay0) + c2 * (ay0 - by0)) / D,
    (a2 * (cx0 - bx0) + b2 * (ax0 - cx0) + c2 * (bx0 - ax0)) / D,
  ];
  const rawR = Math.hypot(ax0 - rawO[0], ay0 - rawO[1]);
  const perim = a + b + c;
  const s = perim / 2;
  const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
  const rawInR = area / s;
  const rawI: [number, number] = [(a * ax0 + b * bx0 + c * cx0) / perim, (a * ay0 + b * by0 + c * cy0) / perim];
  const rawG: [number, number] = [(ax0 + bx0 + cx0) / 3, (ay0 + by0 + cy0) / 3];
  const rawM: [number, number] = [(bx0 + cx0) / 2, 0];
  // Orthocenter H = O + (OA + OB + OC) = A + B + C - 2O
  const rawH: [number, number] = [ax0 + bx0 + cx0 - 2 * rawO[0], ay0 + by0 + cy0 - 2 * rawO[1]];

  // Bounding box preserving exact 1:1 aspect ratio
  const allPts: [number, number][] = [rawA, rawB, rawC];
  if (showCircumcircle) {
    allPts.push([rawO[0] - rawR, rawO[1] - rawR], [rawO[0] + rawR, rawO[1] + rawR]);
  }
  if (showEulerLine) {
    allPts.push(rawO, rawG, rawH);
  }
  const minX = Math.min(...allPts.map((p) => p[0]));
  const maxX = Math.max(...allPts.map((p) => p[0]));
  const minY = Math.min(...allPts.map((p) => p[1]));
  const maxY = Math.max(...allPts.map((p) => p[1]));

  const W = 380;
  const H = 250;
  const padX = 48;
  const padY = 38;
  const scale = Math.min((W - 2 * padX) / Math.max(maxX - minX, 0.1), (H - 2 * padY) / Math.max(maxY - minY, 0.1));
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;
  const mapPt = ([x, y]: [number, number]): [number, number] => [
    W / 2 + (x - midX) * scale,
    H / 2 - (y - midY) * scale,
  ];

  const A = mapPt(rawA);
  const B = mapPt(rawB);
  const C = mapPt(rawC);
  const O = mapPt(rawO);
  const I = mapPt(rawI);
  const G = mapPt(rawG);
  const M = mapPt(rawM);
  const Hpt = mapPt(rawH);
  const footA: [number, number] = [A[0], B[1]];

  const ptMap: Record<string, [number, number]> = { A, B, C, M, G, O, H: Hpt };

  const drawRightCorner = (V: [number, number], P1: [number, number], P2: [number, number]) => {
    const d1 = Math.hypot(P1[0] - V[0], P1[1] - V[1]) || 1;
    const d2 = Math.hypot(P2[0] - V[0], P2[1] - V[1]) || 1;
    return rightAnglePath(V[0], V[1], (P1[0] - V[0]) / d1, (P1[1] - V[1]) / d1, (P2[0] - V[0]) / d2, (P2[1] - V[1]) / d2, 11);
  };

  const drawAngleArc = (V: [number, number], P1: [number, number], P2: [number, number], text: string, color: string) => {
    const a1 = Math.atan2(P1[1] - V[1], P1[0] - V[0]);
    const a2 = Math.atan2(P2[1] - V[1], P2[0] - V[0]);
    let diff = a2 - a1;
    while (diff <= -Math.PI) diff += 2 * Math.PI;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    const sweep: 0 | 1 = diff >= 0 ? 1 : 0;
    const mid = a1 + diff / 2;
    const r = 22;
    return (
      <g>
        <path d={arcPath(V[0], V[1], r, a1, a2, sweep)} fill="none" stroke={color} strokeWidth="1.7" />
        <HaloText x={V[0] + (r + 14) * Math.cos(mid)} y={V[1] + (r + 14) * Math.sin(mid) + 3} textAnchor="middle" fill={color} fontSize={9.5}>
          {text}
        </HaloText>
      </g>
    );
  };

  const colorToArrow = (col: string) => {
    if (col.includes('dc2626')) return `url(#arr-rose-${uid})`;
    if (col.includes('d97706')) return `url(#arr-amber-${uid})`;
    if (col.includes('059669')) return `url(#arr-emerald-${uid})`;
    if (col.includes('4f46e5')) return `url(#arr-indigo-${uid})`;
    return `url(#arr-blue-${uid})`;
  };

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />

        {/* Circumcircle */}
        {showCircumcircle && (
          <g>
            <circle cx={O[0]} cy={O[1]} r={rawR * scale} fill="none" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="5 3" />
            <line x1={O[0]} y1={O[1]} x2={C[0]} y2={C[1]} stroke="#6366f1" strokeWidth="1.2" strokeDasharray="3 2" />
            <circle cx={O[0]} cy={O[1]} r="3.2" fill="#4f46e5" />
            <HaloText x={O[0] + 7} y={O[1] - 4} fill="#4f46e5" fontSize={10}>O</HaloText>
            <HaloText x={(O[0] + C[0]) / 2 + 4} y={(O[1] + C[1]) / 2 - 4} fill="#4f46e5" fontSize={10} fontStyle="italic">R</HaloText>
          </g>
        )}

        {/* Incircle */}
        {showIncircle && (
          <g>
            <circle cx={I[0]} cy={I[1]} r={rawInR * scale} fill="rgba(5, 150, 105, 0.06)" stroke="#059669" strokeWidth="1.4" strokeDasharray="4 2" />
            <line x1={I[0]} y1={I[1]} x2={I[0]} y2={B[1]} stroke="#059669" strokeWidth="1.2" />
            <circle cx={I[0]} cy={I[1]} r="3" fill="#059669" />
            <HaloText x={I[0] + 6} y={I[1] + 10} fill="#047857" fontSize={9.5} fontStyle="italic">r</HaloText>
          </g>
        )}

        {/* Triangle fill & sides */}
        <polygon points={`${A[0]},${A[1]} ${B[0]},${B[1]} ${C[0]},${C[1]}`} fill="rgba(37, 99, 235, 0.07)" stroke="#2563eb" strokeWidth="2.2" strokeLinejoin="round" />

        {/* Right angle marker */}
        {rightAt === 'A' && <path d={drawRightCorner(A, B, C)} fill="none" stroke="#dc2626" strokeWidth="1.4" />}
        {rightAt === 'B' && <path d={drawRightCorner(B, A, C)} fill="none" stroke="#dc2626" strokeWidth="1.4" />}
        {rightAt === 'C' && <path d={drawRightCorner(C, A, B)} fill="none" stroke="#dc2626" strokeWidth="1.4" />}

        {/* Altitude AH */}
        {showAltitudeA && (
          <g>
            {(footA[0] < Math.min(B[0], C[0]) || footA[0] > Math.max(B[0], C[0])) && (
              <line x1={B[0]} y1={B[1]} x2={footA[0]} y2={footA[1]} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
            )}
            <line x1={A[0]} y1={A[1]} x2={footA[0]} y2={footA[1]} stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d={rightAnglePath(footA[0], footA[1], footA[0] < C[0] ? 1 : -1, 0, 0, -1, 9)} fill="none" stroke="#dc2626" strokeWidth="1.3" />
            <circle cx={footA[0]} cy={footA[1]} r="3" fill="#dc2626" />
            <HaloText x={footA[0]} y={footA[1] + 15} textAnchor="middle" fill="#b91c1c" fontSize={10}>H</HaloText>
          </g>
        )}

        {/* Median AM */}
        {(showMedianA || showCentroid) && (
          <g>
            <line x1={A[0]} y1={A[1]} x2={M[0]} y2={M[1]} stroke="#d97706" strokeWidth="1.6" strokeDasharray="5 3" />
            <path d={segmentTicks(B[0], B[1], M[0], M[1], 1)} stroke="#2563eb" strokeWidth="1.4" />
            <path d={segmentTicks(M[0], M[1], C[0], C[1], 1)} stroke="#2563eb" strokeWidth="1.4" />
            <circle cx={M[0]} cy={M[1]} r="3.5" fill="#d97706" stroke="#ffffff" strokeWidth="1.2" />
            <HaloText x={M[0]} y={M[1] + 16} textAnchor="middle" fill="#b45309" fontSize={10.5}>M</HaloText>
          </g>
        )}

        {/* Centroid G */}
        {(showCentroid || showEulerLine) && (
          <g>
            <circle cx={G[0]} cy={G[1]} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={G[0] + 8} y={G[1] + 4} fill="#b91c1c" fontSize={10.5}>G</HaloText>
          </g>
        )}

        {/* Euler Line O - G - H */}
        {showEulerLine && (
          <g>
            <line x1={O[0]} y1={O[1]} x2={Hpt[0]} y2={Hpt[1]} stroke="#7c3aed" strokeWidth="2" />
            <circle cx={Hpt[0]} cy={Hpt[1]} r="4" fill="#7c3aed" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={Hpt[0] - 10} y={Hpt[1] - 6} textAnchor="end" fill="#6d28d9" fontSize={10.5}>H</HaloText>
            <circle cx={O[0]} cy={O[1]} r="4" fill="#4f46e5" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={O[0] + 8} y={O[1] + 12} fill="#4f46e5" fontSize={10.5}>O</HaloText>
          </g>
        )}

        {/* Angle arcs */}
        {angleLabels.A && drawAngleArc(A, B, C, angleLabels.A, '#d97706')}
        {angleLabels.B && drawAngleArc(B, C, A, angleLabels.B, '#059669')}
        {angleLabels.C && drawAngleArc(C, A, B, angleLabels.C, '#7c3aed')}

        {/* Extra barycentric points */}
        {extraPoints.map((ep, idx) => {
          const [wA, wB, wC] = ep.bary;
          const px = wA * A[0] + wB * B[0] + wC * C[0];
          const py = wA * A[1] + wB * B[1] + wC * C[1];
          return (
            <g key={`ep-${idx}`}>
              <circle cx={px} cy={py} r="4" fill={ep.color || '#dc2626'} stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={px + 7} y={py - 5} fill={ep.color || '#b91c1c'} fontSize={10.5}>{ep.label}</HaloText>
            </g>
          );
        })}

        {/* Vector arrows */}
        {vectors.map((v, idx) => {
          const p1 = ptMap[v.from];
          const p2 = ptMap[v.to];
          if (!p1 || !p2) return null;
          return (
            <g key={`vec-${idx}`}>
              <line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} stroke={v.color} strokeWidth="2.4" markerEnd={colorToArrow(v.color)} />
              {v.label && (
                <HaloText x={(p1[0] + p2[0]) / 2 + 6} y={(p1[1] + p2[1]) / 2 - 6} fill={v.color} fontSize={10}>
                  {v.label}
                </HaloText>
              )}
            </g>
          );
        })}

        {/* Side labels */}
        {sideLabels.a && (
          <HaloText
            x={(B[0] + C[0]) / 2}
            y={B[1] + (showAltitudeA || showMedianA ? 28 : 17)}
            textAnchor="middle"
            fill="#1d4ed8"
            fontSize={10.5}
          >
            {sideLabels.a}
          </HaloText>
        )}
        {sideLabels.b && <HaloText x={(A[0] + C[0]) / 2 + 10} y={(A[1] + C[1]) / 2 - 4} fill="#1d4ed8" fontSize={10.5}>{sideLabels.b}</HaloText>}
        {sideLabels.c && <HaloText x={(A[0] + B[0]) / 2 - 10} y={(A[1] + B[1]) / 2 - 4} textAnchor="end" fill="#1d4ed8" fontSize={10.5}>{sideLabels.c}</HaloText>}

        {/* Vertices */}
        <circle cx={A[0]} cy={A[1]} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
        <HaloText x={A[0]} y={A[1] - 10} textAnchor="middle" fontSize={12}>{labels.A || 'A'}</HaloText>

        <circle cx={B[0]} cy={B[1]} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
        <HaloText x={B[0] - 11} y={B[1] + 5} textAnchor="end" fontSize={12}>{labels.B || 'B'}</HaloText>

        <circle cx={C[0]} cy={C[1]} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
        <HaloText x={C[0] + 10} y={C[1] + 5} fontSize={12}>{labels.C || 'C'}</HaloText>
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. EXACT AUTO-SCALED 1:1 COORDINATE PLANE Oxy                              */
/* -------------------------------------------------------------------------- */
export interface CoordPoint {
  label: string;
  x: number;
  y: number;
  color?: string;
}
export interface CoordVector {
  from: [number, number];
  to: [number, number];
  label?: string;
  color?: string;
  dashed?: boolean;
}
export interface CoordSegment {
  from: [number, number];
  to: [number, number];
  label?: string;
  color?: string;
  dashed?: boolean;
}
export interface CoordLine {
  a: number;
  b: number;
  c: number; // ax + by + c = 0
  label?: string;
  color?: string;
  dashed?: boolean;
}
export interface CoordCircle {
  cx: number;
  cy: number;
  r: number;
  label?: string;
  color?: string;
}
export interface CoordParabola {
  a: number;
  b: number;
  c: number; // y = ax^2 + bx + c
  color?: string;
  label?: string;
  showVertex?: boolean;
  showAxis?: boolean;
}
export interface CoordConic {
  kind: 'ellipse' | 'hyperbola' | 'parabola_x';
  a?: number;
  b?: number;
  p?: number; // y^2 = 2px
  color?: string;
  showFoci?: boolean;
  showDirectrix?: boolean;
}

export const ExactCoordinatePlaneSVG: React.FC<{
  points?: CoordPoint[];
  vectors?: CoordVector[];
  segments?: CoordSegment[];
  polygons?: { pts: [number, number][]; fill?: string; stroke?: string }[];
  lines?: CoordLine[];
  circles?: CoordCircle[];
  parabolas?: CoordParabola[];
  conics?: CoordConic[];
  fixedBounds?: { xMin: number; xMax: number; yMin: number; yMax: number };
  equalAspect?: boolean;
  note?: string;
  compact?: boolean;
}> = ({
  points = [],
  vectors = [],
  segments = [],
  polygons = [],
  lines = [],
  circles = [],
  parabolas = [],
  conics = [],
  fixedBounds,
  equalAspect = true,
  note,
  compact,
}) => {
  const uid = useId().replace(/:/g, '');
  const W = 380;
  const H = 270;
  const pad = 28;

  // Gather sample coords for bounding box
  const xs: number[] = [0];
  const ys: number[] = [0];
  points.forEach((p) => { xs.push(p.x); ys.push(p.y); });
  vectors.forEach((v) => { xs.push(v.from[0], v.to[0]); ys.push(v.from[1], v.to[1]); });
  segments.forEach((s) => { xs.push(s.from[0], s.to[0]); ys.push(s.from[1], s.to[1]); });
  polygons.forEach((pg) => pg.pts.forEach(([x, y]) => { xs.push(x); ys.push(y); }));
  circles.forEach((c) => { xs.push(c.cx - c.r, c.cx + c.r); ys.push(c.cy - c.r, c.cy + c.r); });
  parabolas.forEach((p) => {
    const xv = -p.b / (2 * p.a);
    const yv = p.a * xv * xv + p.b * xv + p.c;
    xs.push(xv - 3, xv + 3);
    ys.push(yv, p.c, yv + (p.a > 0 ? 5 : -5));
  });
  conics.forEach((cn) => {
    if (cn.kind === 'ellipse' && cn.a && cn.b) {
      xs.push(-cn.a - 1, cn.a + 1);
      ys.push(-cn.b - 1, cn.b + 1);
    } else if (cn.kind === 'parabola_x' && cn.p) {
      xs.push(-cn.p, cn.p * 2.5);
      const yLim = Math.sqrt(Math.max(1, 2 * cn.p * cn.p * 2));
      ys.push(-yLim, yLim);
    } else if (cn.kind === 'hyperbola' && cn.a && cn.b) {
      xs.push(-cn.a * 2, cn.a * 2);
      ys.push(-cn.b * 2, cn.b * 2);
    }
  });
  lines.forEach((l) => {
    if (Math.abs(l.a) > 1e-6) xs.push(-l.c / l.a);
    if (Math.abs(l.b) > 1e-6) ys.push(-l.c / l.b);
  });

  let xMin = fixedBounds ? fixedBounds.xMin : Math.min(...xs) - 1.5;
  let xMax = fixedBounds ? fixedBounds.xMax : Math.max(...xs) + 1.5;
  let yMin = fixedBounds ? fixedBounds.yMin : Math.min(...ys) - 1.5;
  let yMax = fixedBounds ? fixedBounds.yMax : Math.max(...ys) + 1.5;

  if (xMax - xMin < 4) { const m = (xMin + xMax) / 2; xMin = m - 2.5; xMax = m + 2.5; }
  if (yMax - yMin < 4) { const m = (yMin + yMax) / 2; yMin = m - 2.5; yMax = m + 2.5; }

  const plotW = W - 2 * pad;
  const plotH = H - 2 * pad;

  let scaleX = plotW / (xMax - xMin);
  let scaleY = plotH / (yMax - yMin);
  if (equalAspect) {
    const s = Math.min(scaleX, scaleY);
    scaleX = s;
    scaleY = s;
    const cxWorld = (xMin + xMax) / 2;
    const cyWorld = (yMin + yMax) / 2;
    xMin = cxWorld - plotW / (2 * s);
    xMax = cxWorld + plotW / (2 * s);
    yMin = cyWorld - plotH / (2 * s);
    yMax = cyWorld + plotH / (2 * s);
  }

  const mapX = (x: number) => pad + (x - xMin) * scaleX;
  const mapY = (y: number) => H - pad - (y - yMin) * scaleY;

  const ox = mapX(0);
  const oy = mapY(0);

  const niceStep = (range: number) => {
    const rough = range / 6;
    const pow = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / pow;
    if (norm < 1.5) return pow;
    if (norm < 3.5) return 2 * pow;
    if (norm < 7.5) return 5 * pow;
    return 10 * pow;
  };
  const stepX = niceStep(xMax - xMin);
  const stepY = niceStep(yMax - yMin);

  const xGridTicks: number[] = [];
  for (let v = Math.ceil(xMin / stepX) * stepX; v <= xMax; v += stepX) {
    xGridTicks.push(Number(v.toFixed(4)));
  }
  const yGridTicks: number[] = [];
  for (let v = Math.ceil(yMin / stepY) * stepY; v <= yMax; v += stepY) {
    yGridTicks.push(Number(v.toFixed(4)));
  }

  const colorToArrow = (col = '#2563eb') => {
    if (col.includes('dc2626')) return `url(#arr-rose-${uid})`;
    if (col.includes('d97706')) return `url(#arr-amber-${uid})`;
    if (col.includes('059669')) return `url(#arr-emerald-${uid})`;
    if (col.includes('7c3aed')) return `url(#arr-purple-${uid})`;
    if (col.includes('4f46e5')) return `url(#arr-indigo-${uid})`;
    return `url(#arr-blue-${uid})`;
  };

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        <clipPath id={`clip-oxy-${uid}`}>
          <rect x={pad} y={pad} width={plotW} height={plotH} />
        </clipPath>

        {/* Adaptive coordinate grid */}
        {xGridTicks.map((x) => (
          <line key={`gx-${x}`} x1={mapX(x)} y1={pad} x2={mapX(x)} y2={H - pad} stroke="#f1f5f9" strokeWidth="1" />
        ))}
        {yGridTicks.map((y) => (
          <line key={`gy-${y}`} x1={pad} y1={mapY(y)} x2={W - pad} y2={mapY(y)} stroke="#f1f5f9" strokeWidth="1" />
        ))}

        {/* Axes */}
        {oy >= pad && oy <= H - pad && (
          <>
            <line x1={pad - 8} y1={oy} x2={W - pad + 12} y2={oy} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={W - pad + 11} y={oy - 7} textAnchor="end" fontStyle="italic">x</HaloText>
          </>
        )}
        {ox >= pad && ox <= W - pad && (
          <>
            <line x1={ox} y1={H - pad + 8} x2={ox} y2={pad - 10} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={ox + 8} y={pad - 2} fontStyle="italic">y</HaloText>
          </>
        )}
        {ox >= pad && ox <= W - pad && oy >= pad && oy <= H - pad && (
          <HaloText x={ox - 10} y={oy + 13} fill="#475569" fontSize={9.5}>O</HaloText>
        )}

        {/* Numeric ticks */}
        {xGridTicks.filter((v) => Math.abs(v) > 1e-6).map((x) => {
          const ty = Math.min(Math.max(oy, pad), H - pad);
          return (
            <g key={`tx-${x}`}>
              <line x1={mapX(x)} y1={ty - 3} x2={mapX(x)} y2={ty + 3} stroke="#94a3b8" strokeWidth="1" />
              <HaloText x={mapX(x)} y={ty + 13} textAnchor="middle" fill="#64748b" fontSize={8.5} fontWeight={600}>
                {x}
              </HaloText>
            </g>
          );
        })}
        {yGridTicks.filter((v) => Math.abs(v) > 1e-6).map((y) => {
          const tx = Math.min(Math.max(ox, pad), W - pad);
          return (
            <g key={`ty-${y}`}>
              <line x1={tx - 3} y1={mapY(y)} x2={tx + 3} y2={mapY(y)} stroke="#94a3b8" strokeWidth="1" />
              <HaloText x={tx - 6} y={mapY(y) + 3} textAnchor="end" fill="#64748b" fontSize={8.5} fontWeight={600}>
                {y}
              </HaloText>
            </g>
          );
        })}

        {/* Clipped geometric objects */}
        <g clipPath={`url(#clip-oxy-${uid})`}>
          {polygons.map((pg, i) => (
            <polygon
              key={`pg-${i}`}
              points={pg.pts.map(([x, y]) => `${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`).join(' ')}
              fill={pg.fill || 'rgba(37, 99, 235, 0.08)'}
              stroke={pg.stroke || '#2563eb'}
              strokeWidth="1.8"
            />
          ))}

          {/* Lines ax + by + c = 0 */}
          {lines.map((l, i) => {
            const pts: [number, number][] = [];
            if (Math.abs(l.b) > 1e-8) {
              pts.push([xMin - 1, (-l.c - l.a * (xMin - 1)) / l.b]);
              pts.push([xMax + 1, (-l.c - l.a * (xMax + 1)) / l.b]);
            } else if (Math.abs(l.a) > 1e-8) {
              const xv = -l.c / l.a;
              pts.push([xv, yMin - 1], [xv, yMax + 1]);
            }
            if (pts.length < 2) return null;
            return (
              <line
                key={`ln-${i}`}
                x1={mapX(pts[0][0])}
                y1={mapY(pts[0][1])}
                x2={mapX(pts[1][0])}
                y2={mapY(pts[1][1])}
                stroke={l.color || '#2563eb'}
                strokeWidth="2.1"
                strokeDasharray={l.dashed ? '5 3' : undefined}
              />
            );
          })}

          {/* Circles */}
          {circles.map((c, i) => (
            <ellipse
              key={`cir-${i}`}
              cx={mapX(c.cx)}
              cy={mapY(c.cy)}
              rx={c.r * scaleX}
              ry={c.r * scaleY}
              fill="rgba(37, 99, 235, 0.06)"
              stroke={c.color || '#2563eb'}
              strokeWidth="2.2"
            />
          ))}

          {/* Parabolas y = ax^2 + bx + c */}
          {parabolas.map((p, i) => {
            const pts: string[] = [];
            const steps = 120;
            for (let k = 0; k <= steps; k++) {
              const x = xMin + (k / steps) * (xMax - xMin);
              const y = p.a * x * x + p.b * x + p.c;
              if (y >= yMin - 2 && y <= yMax + 2) {
                pts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
              }
            }
            const xv = -p.b / (2 * p.a);
            const yv = p.a * xv * xv + p.b * xv + p.c;
            return (
              <g key={`par-${i}`}>
                {p.showAxis && (
                  <line x1={mapX(xv)} y1={pad} x2={mapX(xv)} y2={H - pad} stroke="#d97706" strokeWidth="1.3" strokeDasharray="4 3" />
                )}
                <polyline fill="none" stroke={p.color || '#2563eb'} strokeWidth="2.4" points={pts.join(' ')} />
                {p.showVertex && (
                  <circle cx={mapX(xv)} cy={mapY(yv)} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
                )}
              </g>
            );
          })}

          {/* Conics */}
          {conics.map((cn, i) => {
            if (cn.kind === 'ellipse' && cn.a && cn.b) {
              const cVal = Math.sqrt(Math.max(0, cn.a * cn.a - cn.b * cn.b));
              return (
                <g key={`con-${i}`}>
                  <ellipse
                    cx={mapX(0)}
                    cy={mapY(0)}
                    rx={cn.a * scaleX}
                    ry={cn.b * scaleY}
                    fill="rgba(37, 99, 235, 0.06)"
                    stroke={cn.color || '#2563eb'}
                    strokeWidth="2.3"
                  />
                  {cn.showFoci && cVal > 0 && (
                    <>
                      <circle cx={mapX(-cVal)} cy={mapY(0)} r="3.8" fill="#dc2626" />
                      <circle cx={mapX(cVal)} cy={mapY(0)} r="3.8" fill="#dc2626" />
                      <HaloText x={mapX(-cVal)} y={mapY(0) - 9} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₁</HaloText>
                      <HaloText x={mapX(cVal)} y={mapY(0) - 9} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₂</HaloText>
                    </>
                  )}
                </g>
              );
            }
            if (cn.kind === 'hyperbola' && cn.a && cn.b) {
              const cVal = Math.sqrt(cn.a * cn.a + cn.b * cn.b);
              const rightPts: string[] = [];
              const leftPts: string[] = [];
              const maxSpanX = Math.max(Math.abs(xMin), Math.abs(xMax)) + 1;
              const maxSpanY = Math.max(Math.abs(yMin), Math.abs(yMax)) + 1;
              const maxT = Math.acosh(Math.max(1.05, maxSpanX / cn.a)) + 0.2;
              for (let k = -48; k <= 48; k++) {
                const t = (k / 48) * maxT;
                const hx = cn.a * Math.cosh(t);
                const hy = cn.b * Math.sinh(t);
                if (Math.abs(hy) <= maxSpanY + 1) {
                  rightPts.push(`${mapX(hx).toFixed(1)},${mapY(hy).toFixed(1)}`);
                  leftPts.push(`${mapX(-hx).toFixed(1)},${mapY(hy).toFixed(1)}`);
                }
              }
              const asymX = maxSpanX;
              const asymY = (cn.b / cn.a) * asymX;
              return (
                <g key={`con-${i}`}>
                  <line x1={mapX(-asymX)} y1={mapY(-asymY)} x2={mapX(asymX)} y2={mapY(asymY)} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
                  <line x1={mapX(-asymX)} y1={mapY(asymY)} x2={mapX(asymX)} y2={mapY(-asymY)} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
                  <polyline fill="none" stroke={cn.color || '#d97706'} strokeWidth="2.3" points={leftPts.join(' ')} />
                  <polyline fill="none" stroke={cn.color || '#d97706'} strokeWidth="2.3" points={rightPts.join(' ')} />
                  {cn.showFoci && (
                    <>
                      <circle cx={mapX(-cVal)} cy={mapY(0)} r="3.8" fill="#dc2626" />
                      <circle cx={mapX(cVal)} cy={mapY(0)} r="3.8" fill="#dc2626" />
                      <HaloText x={mapX(-cVal)} y={mapY(0) + 15} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₁</HaloText>
                      <HaloText x={mapX(cVal)} y={mapY(0) + 15} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₂</HaloText>
                    </>
                  )}
                </g>
              );
            }
            if (cn.kind === 'parabola_x' && cn.p) {
              const pts: string[] = [];
              const maxYVal = Math.max(Math.abs(yMin), Math.abs(yMax)) + 1;
              for (let k = -60; k <= 60; k++) {
                const y = (k / 60) * maxYVal;
                const x = (y * y) / (2 * cn.p);
                if (x <= xMax + 1) pts.push(`${mapX(x).toFixed(1)},${mapY(y).toFixed(1)}`);
              }
              return (
                <g key={`con-${i}`}>
                  {cn.showDirectrix && (
                    <>
                      <line x1={mapX(-cn.p / 2)} y1={pad} x2={mapX(-cn.p / 2)} y2={H - pad} stroke="#d97706" strokeWidth="1.6" strokeDasharray="5 3" />
                      <HaloText x={mapX(-cn.p / 2) - 5} y={pad + 14} textAnchor="end" fill="#b45309" fontSize={9.5}>
                        Δ: x = {-cn.p / 2}
                      </HaloText>
                    </>
                  )}
                  <polyline fill="none" stroke={cn.color || '#2563eb'} strokeWidth="2.4" points={pts.join(' ')} />
                  {cn.showFoci && (
                    <>
                      <circle cx={mapX(cn.p / 2)} cy={mapY(0)} r="4" fill="#dc2626" />
                      <HaloText x={mapX(cn.p / 2)} y={mapY(0) - 9} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>
                        F({cn.p / 2}; 0)
                      </HaloText>
                    </>
                  )}
                </g>
              );
            }
            return null;
          })}

          {/* Segments */}
          {segments.map((s, i) => (
            <line
              key={`seg-${i}`}
              x1={mapX(s.from[0])}
              y1={mapY(s.from[1])}
              x2={mapX(s.to[0])}
              y2={mapY(s.to[1])}
              stroke={s.color || '#64748b'}
              strokeWidth="1.8"
              strokeDasharray={s.dashed ? '4 3' : undefined}
            />
          ))}

          {/* Vectors */}
          {vectors.map((v, i) => (
            <line
              key={`vec-${i}`}
              x1={mapX(v.from[0])}
              y1={mapY(v.from[1])}
              x2={mapX(v.to[0])}
              y2={mapY(v.to[1])}
              stroke={v.color || '#2563eb'}
              strokeWidth="2.4"
              strokeDasharray={v.dashed ? '5 3' : undefined}
              markerEnd={colorToArrow(v.color)}
            />
          ))}
        </g>

        {/* Labels rendered outside clipPath so text never gets cropped */}
        {lines.map((l, i) =>
          l.label ? (
            <HaloText key={`ll-${i}`} x={W - pad - 4} y={pad + 15 + i * 14} textAnchor="end" fill={l.color || '#2563eb'} fontSize={9.5}>
              {l.label}
            </HaloText>
          ) : null
        )}
        {vectors.map((v, i) =>
          v.label ? (
            <HaloText
              key={`vl-${i}`}
              x={(mapX(v.from[0]) + mapX(v.to[0])) / 2 + 6}
              y={(mapY(v.from[1]) + mapY(v.to[1])) / 2 - 6}
              fill={v.color || '#2563eb'}
              fontSize={9.5}
            >
              {v.label}
            </HaloText>
          ) : null
        )}
        {(() => {
          const placedLabels: { x: number; y: number }[] = [];
          return points.map((p, i) => {
            const px = mapX(p.x);
            const py = mapY(p.y);
            const nearRight = px > W - pad - 54;
            const nearTop = py < pad + 18;
            const candidates: { dx: number; dy: number; anchor: 'start' | 'end' }[] = [
              { dx: nearRight ? -8 : 7, dy: nearTop ? 14 : -7, anchor: nearRight ? 'end' : 'start' },
              { dx: nearRight ? -8 : 7, dy: nearTop ? -7 : 15, anchor: nearRight ? 'end' : 'start' },
              { dx: nearRight ? 7 : -8, dy: -7, anchor: nearRight ? 'start' : 'end' },
              { dx: nearRight ? 7 : -8, dy: 15, anchor: nearRight ? 'start' : 'end' },
            ];
            let chosen = candidates[0];
            for (const cand of candidates) {
              const lx = px + cand.dx;
              const ly = py + cand.dy;
              const collides = placedLabels.some((o) => Math.abs(o.x - lx) < 42 && Math.abs(o.y - ly) < 13);
              if (!collides && lx > 10 && lx < W - 10 && ly > 12 && ly < H - 6) {
                chosen = cand;
                break;
              }
            }
            placedLabels.push({ x: px + chosen.dx, y: py + chosen.dy });
            return (
              <g key={`pt-${i}`}>
                <circle cx={px} cy={py} r="4" fill={p.color || '#dc2626'} stroke="#ffffff" strokeWidth="1.4" />
                <HaloText
                  x={px + chosen.dx}
                  y={py + chosen.dy}
                  textAnchor={chosen.anchor}
                  fill={p.color || '#0f172a'}
                  fontSize={9.5}
                >
                  {p.label}
                </HaloText>
              </g>
            );
          });
        })()}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. EXACT QUADRATIC SIGN CHART (Bảng xét dấu tam thức bậc hai)              */
/* -------------------------------------------------------------------------- */
export const ExactSignChartSVG: React.FC<{
  exprLabel: string;
  roots: string[];
  signs: ('+' | '-')[];
  highlightRegions?: number[]; // 0-indexed intervals between -∞, roots, +∞
  note?: string;
  compact?: boolean;
}> = ({ exprLabel, roots, signs, highlightRegions = [], note, compact }) => {
  const W = 380;
  const H = 128;
  const x0 = 96;
  const xEnd = 366;
  const span = xEnd - x0;
  const rootXs = roots.map((_, idx) => x0 + ((idx + 1) / (roots.length + 1)) * span);
  const boundaries = [x0, ...rootXs, xEnd];

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        {/* Table frame */}
        <rect x="10" y="14" width="360" height="96" rx="8" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.4" />
        <line x1="10" y1="54" x2="370" y2="54" stroke="#cbd5e1" strokeWidth="1.3" />
        <line x1={x0} y1="14" x2={x0} y2="110" stroke="#cbd5e1" strokeWidth="1.3" />

        {/* Highlight solution intervals */}
        {highlightRegions.map((regIdx) => {
          const left = boundaries[regIdx];
          const right = boundaries[regIdx + 1];
          if (left === undefined || right === undefined) return null;
          return <rect key={regIdx} x={left + 2} y="56" width={right - left - 4} height="52" fill="rgba(5, 150, 105, 0.14)" rx="4" />;
        })}

        {/* Headers */}
        <HaloText x={53} y={38} textAnchor="middle" fontSize={11} fontStyle="italic">x</HaloText>
        <HaloText x={53} y={85} textAnchor="middle" fill="#1d4ed8" fontSize={10}>{exprLabel}</HaloText>

        {/* -∞ and +∞ */}
        <HaloText x={x0 + 16} y={38} textAnchor="middle" fill="#475569" fontSize={10.5}>-∞</HaloText>
        <HaloText x={xEnd - 16} y={38} textAnchor="middle" fill="#475569" fontSize={10.5}>+∞</HaloText>

        {/* Roots & vertical zeros */}
        {roots.map((r, i) => (
          <g key={i}>
            <HaloText x={rootXs[i]} y={38} textAnchor="middle" fill="#dc2626" fontSize={11}>{r}</HaloText>
            <line x1={rootXs[i]} y1="54" x2={rootXs[i]} y2="110" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 2" />
            <HaloText x={rootXs[i]} y={86} textAnchor="middle" fill="#0f172a" fontSize={11.5}>0</HaloText>
          </g>
        ))}

        {/* Signs */}
        {signs.map((sg, i) => {
          const cx = (boundaries[i] + boundaries[i + 1]) / 2;
          return (
            <HaloText
              key={i}
              x={cx}
              y={88}
              textAnchor="middle"
              fill={sg === '+' ? '#059669' : '#dc2626'}
              fontSize={16}
              fontWeight={800}
            >
              {sg}
            </HaloText>
          );
        })}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. EXACT STATISTICS BOXPLOT / COMPARISON CHART                             */
/* -------------------------------------------------------------------------- */
function computeStats(raw: number[]) {
  const arr = [...raw].sort((a, b) => a - b);
  const n = arr.length;
  const median = (sub: number[]) => {
    const m = sub.length;
    return m % 2 === 1 ? sub[(m - 1) / 2] : (sub[m / 2 - 1] + sub[m / 2]) / 2;
  };
  const q2 = median(arr);
  const lower = arr.slice(0, Math.floor(n / 2));
  const upper = arr.slice(Math.ceil(n / 2));
  const q1 = median(lower);
  const q3 = median(upper);
  const iqr = q3 - q1;
  const upperFence = q3 + 1.5 * iqr;
  const lowerFence = q1 - 1.5 * iqr;
  const outliers = arr.filter((v) => v < lowerFence || v > upperFence);
  const inliers = arr.filter((v) => v >= lowerFence && v <= upperFence);
  const mean = arr.reduce((s, v) => s + v, 0) / n;
  return {
    min: inliers[0] ?? arr[0],
    max: inliers[inliers.length - 1] ?? arr[n - 1],
    q1,
    q2,
    q3,
    iqr,
    mean,
    outliers,
    allMin: arr[0],
    allMax: arr[n - 1],
  };
}

export const ExactStatisticsChartSVG: React.FC<{
  series: { label: string; values?: number[]; summary?: { mean: number; sd: number; min?: number; max?: number }; color: string }[];
  unit?: string;
  note?: string;
  compact?: boolean;
}> = ({ series, unit = '', note, compact }) => {
  const computed = series.map((s) => ({
    ...s,
    stats: s.values ? computeStats(s.values) : null,
  }));

  const allNums: number[] = [];
  computed.forEach((c) => {
    if (c.stats) allNums.push(c.stats.allMin, c.stats.allMax);
    else if (c.summary) {
      allNums.push(c.summary.mean - 2.5 * c.summary.sd, c.summary.mean + 2.5 * c.summary.sd);
    }
  });
  const dMin = Math.min(...allNums);
  const dMax = Math.max(...allNums);
  const padVal = Math.max((dMax - dMin) * 0.12, 1);
  const vMin = dMin - padVal;
  const vMax = dMax + padVal;

  const W = 380;
  const rowH = 74;
  const H = series.length * rowH + 46;
  const left = 68;
  const right = 358;
  const mapX = (v: number) => left + ((v - vMin) / (vMax - vMin)) * (right - left);

  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        {computed.map((item, idx) => {
          const cy = 42 + idx * rowH;
          if (item.stats) {
            const st = item.stats;
            const xMin = mapX(st.min);
            const xQ1 = mapX(st.q1);
            const xQ2 = mapX(st.q2);
            const xQ3 = mapX(st.q3);
            const xMax = mapX(st.max);
            return (
              <g key={idx}>
                <HaloText x={10} y={cy + 4} fill={item.color} fontSize={10}>{item.label}</HaloText>
                {/* Whiskers */}
                <line x1={xMin} y1={cy} x2={xQ1} y2={cy} stroke={item.color} strokeWidth="2" />
                <line x1={xQ3} y1={cy} x2={xMax} y2={cy} stroke={item.color} strokeWidth="2" />
                <line x1={xMin} y1={cy - 10} x2={xMin} y2={cy + 10} stroke={item.color} strokeWidth="2" />
                <line x1={xMax} y1={cy - 10} x2={xMax} y2={cy + 10} stroke={item.color} strokeWidth="2" />
                {/* Box Q1..Q3 */}
                <rect x={xQ1} y={cy - 14} width={Math.max(4, xQ3 - xQ1)} height={28} fill={item.color} fillOpacity={0.14} stroke={item.color} strokeWidth="2" rx="3" />
                {/* Median Q2 */}
                <line x1={xQ2} y1={cy - 14} x2={xQ2} y2={cy + 14} stroke="#dc2626" strokeWidth="2.5" />
                {/* Value labels */}
                <HaloText x={xMin} y={cy + 25} textAnchor="middle" fill="#475569" fontSize={8.5}>{st.min}</HaloText>
                <HaloText x={xQ1} y={cy - 18} textAnchor="middle" fill={item.color} fontSize={8.5}>Q₁={st.q1}</HaloText>
                <HaloText x={xQ2} y={cy + 26} textAnchor="middle" fill="#b91c1c" fontSize={8.5}>Q₂={st.q2}</HaloText>
                <HaloText x={xQ3} y={cy - 18} textAnchor="middle" fill={item.color} fontSize={8.5}>Q₃={st.q3}</HaloText>
                <HaloText x={xMax} y={cy + 25} textAnchor="middle" fill="#475569" fontSize={8.5}>{st.max}</HaloText>
                {/* Outliers */}
                {st.outliers.map((ov, oi) => (
                  <g key={oi}>
                    <circle cx={mapX(ov)} cy={cy} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
                    <HaloText x={mapX(ov)} y={cy - 10} textAnchor="middle" fill="#dc2626" fontSize={9}>
                      {ov} (ngoại lệ)
                    </HaloText>
                  </g>
                ))}
              </g>
            );
          }
          if (item.summary) {
            const { mean, sd } = item.summary;
            const xm = mapX(mean);
            const xl = mapX(mean - sd);
            const xr = mapX(mean + sd);
            return (
              <g key={idx}>
                <HaloText x={10} y={cy + 4} fill={item.color} fontSize={10}>{item.label}</HaloText>
                <rect x={xl} y={cy - 11} width={Math.max(4, xr - xl)} height={22} fill={item.color} fillOpacity={0.18} stroke={item.color} strokeWidth="1.8" rx="4" />
                <line x1={xm} y1={cy - 15} x2={xm} y2={cy + 15} stroke="#0f172a" strokeWidth="2.2" />
                <HaloText x={xm} y={cy - 18} textAnchor="middle" fill={item.color} fontSize={9}>
                  x̄={mean} ± s={sd.toFixed(2)}
                </HaloText>
              </g>
            );
          }
          return null;
        })}
        {/* Bottom scale axis */}
        <line x1={left} y1={H - 22} x2={right} y2={H - 22} stroke="#475569" strokeWidth="1.3" />
        {[dMin, (dMin + dMax) / 2, dMax].map((t, i) => (
          <g key={i}>
            <line x1={mapX(t)} y1={H - 25} x2={mapX(t)} y2={H - 19} stroke="#475569" strokeWidth="1.2" />
            <HaloText x={mapX(t)} y={H - 7} textAnchor="middle" fill="#475569" fontSize={8.5}>
              {Number(t.toFixed(1))}{unit}
            </HaloText>
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. EXACT POLYGON & VECTOR SCHEMATICS (Square, Rect, Hexagon, Trap, Quad)   */
/* -------------------------------------------------------------------------- */
export const ExactPolygonVectorSVG: React.FC<{
  kind:
    | 'square_center'
    | 'square_mid_sym'
    | 'square_dot'
    | 'square_diff'
    | 'rectangle'
    | 'hexagon_center'
    | 'trapezoid_mid'
    | 'quad_varignon'
    | 'quad_two_mid'
    | 'parallelogram_eq'
    | 'parallelogram_ext_M'
    | 'parallelogram_mid_BC'
    | 'segment_ratio'
    | 'closed_quad_loop'
    | 'collinear_angle';
  params?: { w?: number; h?: number; wLabel?: string; hLabel?: string; showMidBC?: boolean };
  note?: string;
  compact?: boolean;
}> = ({ kind, params, note, compact }) => {
  const uid = useId().replace(/:/g, '');

  if (kind === 'hexagon_center') {
    const cx = 185, cy = 115, R = 82;
    const names = ['A', 'B', 'C', 'D', 'E', 'F'];
    const pts = names.map((_, i) => {
      const ang = -Math.PI + (i * Math.PI) / 3;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)] as [number, number];
    });
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 230" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <polygon points={pts.map((p) => p.join(',')).join(' ')} fill="rgba(37, 99, 235, 0.06)" stroke="#94a3b8" strokeWidth="1.5" />
          {/* Diagonals through O */}
          {[0, 1, 2].map((i) => (
            <line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={pts[i + 3][0]} y2={pts[i + 3][1]} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
          ))}
          {/* Highlight vector OC and equal vectors FO, AB, ED */}
          <line x1={cx} y1={cy} x2={pts[2][0]} y2={pts[2][1]} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />
          <line x1={pts[5][0]} y1={pts[5][1]} x2={cx} y2={cy} stroke="#2563eb" strokeWidth="2.2" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={pts[0][0]} y1={pts[0][1]} x2={pts[1][0]} y2={pts[1][1]} stroke="#059669" strokeWidth="2.2" markerEnd={`url(#arr-emerald-${uid})`} />
          <line x1={pts[4][0]} y1={pts[4][1]} x2={pts[3][0]} y2={pts[3][1]} stroke="#059669" strokeWidth="2.2" markerEnd={`url(#arr-emerald-${uid})`} />
          <circle cx={cx} cy={cy} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
          <HaloText x={cx + 8} y={cy + 14} fill="#dc2626" fontSize={11}>O</HaloText>
          {pts.map(([x, y], i) => {
            const ang = -Math.PI + (i * Math.PI) / 3;
            return (
              <g key={i}>
                <circle cx={x} cy={y} r="3.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
                <HaloText x={cx + (R + 15) * Math.cos(ang)} y={cy + (R + 15) * Math.sin(ang) + 4} textAnchor="middle" fontSize={11.5}>
                  {names[i]}
                </HaloText>
              </g>
            );
          })}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'rectangle') {
    const rw = params?.w ?? 4;
    const rh = params?.h ?? 3;
    const scale = Math.min(220 / rw, 145 / rh);
    const Wp = rw * scale;
    const Hp = rh * scale;
    const x0 = (370 - Wp) / 2;
    const y0 = (225 - Hp) / 2;
    const x1 = x0 + Wp;
    const y1 = y0 + Hp;
    const mx = x1;
    const my = (y0 + y1) / 2;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 225" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <rect x={x0} y={y0} width={Wp} height={Hp} fill="rgba(37, 99, 235, 0.06)" stroke="#475569" strokeWidth="1.8" />
          <path d={rightAnglePath(x0, y0, 1, 0, 0, 1, 11)} fill="none" stroke="#64748b" strokeWidth="1.3" />
          <path d={rightAnglePath(x1, y0, -1, 0, 0, 1, 11)} fill="none" stroke="#64748b" strokeWidth="1.3" />
          <line x1={x0} y1={y0} x2={x1 - 3} y2={y0} stroke="#2563eb" strokeWidth="2.4" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={x0} y1={y0} x2={x0} y2={y1 - 3} stroke="#d97706" strokeWidth="2.4" markerEnd={`url(#arr-amber-${uid})`} />
          {params?.showMidBC ? (
            <>
              <line x1={x0} y1={y0} x2={mx - 2} y2={my} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
              <circle cx={mx} cy={my} r="4" fill="#dc2626" stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={mx + 10} y={my + 4} fill="#dc2626" fontSize={11.5}>M</HaloText>
            </>
          ) : (
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y1 - 3} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
          )}
          <HaloText x={(x0 + x1) / 2} y={y0 - 10} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>{params?.wLabel || `AB = ${rw}`}</HaloText>
          <HaloText x={x0 - 12} y={(y0 + y1) / 2 + 4} textAnchor="end" fill="#b45309" fontSize={10.5}>{params?.hLabel || `AD = ${rh}`}</HaloText>
          {[
            { x: x0, y: y0, l: 'A', dx: -12, dy: -6 },
            { x: x1, y: y0, l: 'B', dx: 10, dy: -6 },
            { x: x1, y: y1, l: 'C', dx: 10, dy: 14 },
            { x: x0, y: y1, l: 'D', dx: -12, dy: 14 },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.x} cy={v.y} r="3.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.x + v.dx} y={v.y + v.dy} fontSize={12}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'square_mid_sym') {
    // Square ABCD side s=110; M midpoint of AB; N symmetric to C across D -> DN = CD leftwards!
    const s = 110, x0 = 155, y0 = 42, x1 = x0 + s, y1 = y0 + s;
    const mx = x0 + s / 2, my = y0;
    const nx = x0 - s, ny = y1;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 210" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <rect x={x0} y={y0} width={s} height={s} fill="rgba(37, 99, 235, 0.06)" stroke="#475569" strokeWidth="1.8" />
          <line x1={nx} y1={ny} x2={x0} y2={y1} stroke="#475569" strokeWidth="1.6" strokeDasharray="4 3" />
          <path d={segmentTicks(nx, ny, x0, y1, 2)} stroke="#475569" strokeWidth="1.4" />
          <path d={segmentTicks(x0, y1, x1, y1, 2)} stroke="#475569" strokeWidth="1.4" />
          <line x1={mx} y1={my} x2={x0} y2={y1} stroke="#2563eb" strokeWidth="2.4" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={mx} y1={my} x2={nx + 3} y2={ny - 2} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
          {[
            { x: x0, y: y0, l: 'A', dx: -12, dy: -6 },
            { x: x1, y: y0, l: 'B', dx: 10, dy: -6 },
            { x: x1, y: y1, l: 'C', dx: 10, dy: 14 },
            { x: x0, y: y1, l: 'D', dx: 4, dy: 16 },
            { x: mx, y: my, l: 'M', dx: 0, dy: -10, col: '#2563eb' },
            { x: nx, y: ny, l: 'N', dx: -12, dy: 14, col: '#dc2626' },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.x} cy={v.y} r="3.8" fill={v.col || '#0f172a'} stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.x + v.dx} y={v.y + v.dy} fill={v.col || '#0f172a'} fontSize={11.5}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'trapezoid_mid') {
    const ax = 54, ay = 175, bx = 314, by = 175;
    const dx = 118, dy = 55, cx = 248, cy = 55; // AB = 260, CD = 130 (EXACT AB = 2CD!)
    const mx = (ax + dx) / 2, my = (ay + dy) / 2;
    const nx = (bx + cx) / 2, ny = (by + cy) / 2;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 215" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="rgba(37, 99, 235, 0.06)" stroke="#475569" strokeWidth="1.8" />
          <line x1={mx} y1={my} x2={nx - 3} y2={ny} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
          <line x1={ax} y1={ay} x2={bx - 3} y2={by} stroke="#2563eb" strokeWidth="2.2" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={dx} y1={dy} x2={cx - 3} y2={cy} stroke="#059669" strokeWidth="2.2" markerEnd={`url(#arr-emerald-${uid})`} />
          <HaloText x={(ax + bx) / 2} y={ay + 18} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>AB = 2CD</HaloText>
          <HaloText x={(mx + nx) / 2} y={my - 8} textAnchor="middle" fill="#dc2626" fontSize={10.5}>Đường trung bình MN</HaloText>
          {[
            { x: ax, y: ay, l: 'A', dx: -12, dy: 12 },
            { x: bx, y: by, l: 'B', dx: 10, dy: 12 },
            { x: cx, y: cy, l: 'C', dx: 10, dy: -6 },
            { x: dx, y: dy, l: 'D', dx: -12, dy: -6 },
            { x: mx, y: my, l: 'M', dx: -14, dy: 4, col: '#dc2626' },
            { x: nx, y: ny, l: 'N', dx: 10, dy: 4, col: '#dc2626' },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.x} cy={v.y} r="3.8" fill={v.col || '#0f172a'} stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.x + v.dx} y={v.y + v.dy} fill={v.col || '#0f172a'} fontSize={11.5}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'quad_varignon' || kind === 'quad_two_mid' || kind === 'closed_quad_loop') {
    const A: [number, number] = [66, 172];
    const B: [number, number] = [108, 46];
    const C: [number, number] = [282, 64];
    const D: [number, number] = [312, 182];
    const M: [number, number] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const N: [number, number] = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2];
    const P: [number, number] = [(C[0] + D[0]) / 2, (C[1] + D[1]) / 2];
    const Q: [number, number] = [(D[0] + A[0]) / 2, (D[1] + A[1]) / 2];
    const I: [number, number] = [(M[0] + P[0]) / 2, (M[1] + P[1]) / 2];
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <polygon points={`${A} ${B} ${C} ${D}`} fill="rgba(148, 163, 184, 0.08)" stroke="#64748b" strokeWidth="1.6" />
          {kind === 'quad_varignon' && (
            <>
              <line x1={A[0]} y1={A[1]} x2={C[0]} y2={C[1]} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
              <polygon points={`${M} ${N} ${P} ${Q}`} fill="rgba(37, 99, 235, 0.1)" stroke="#2563eb" strokeWidth="2" />
              <line x1={M[0]} y1={M[1]} x2={N[0]} y2={N[1]} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
              <line x1={Q[0]} y1={Q[1]} x2={P[0]} y2={P[1]} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
              {[
                { p: M, l: 'M', dx: -14, dy: -2 },
                { p: N, l: 'N', dx: 0, dy: -10 },
                { p: P, l: 'P', dx: 12, dy: 4 },
                { p: Q, l: 'Q', dx: 0, dy: 16 },
              ].map((m) => (
                <g key={m.l}>
                  <circle cx={m.p[0]} cy={m.p[1]} r="3.6" fill="#2563eb" stroke="#ffffff" strokeWidth="1.2" />
                  <HaloText x={m.p[0] + m.dx} y={m.p[1] + m.dy} fill="#1d4ed8" fontSize={11}>{m.l}</HaloText>
                </g>
              ))}
            </>
          )}
          {kind === 'quad_two_mid' && (
            <>
              <line x1={M[0]} y1={M[1]} x2={P[0]} y2={P[1]} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
              <line x1={B[0]} y1={B[1]} x2={C[0]} y2={C[1]} stroke="#2563eb" strokeWidth="2" markerEnd={`url(#arr-blue-${uid})`} />
              <line x1={A[0]} y1={A[1]} x2={D[0]} y2={D[1]} stroke="#059669" strokeWidth="2" markerEnd={`url(#arr-emerald-${uid})`} />
              <circle cx={M[0]} cy={M[1]} r="3.8" fill="#dc2626" />
              <HaloText x={M[0] - 14} y={M[1] + 4} fill="#dc2626" fontSize={11}>M</HaloText>
              <circle cx={P[0]} cy={P[1]} r="3.8" fill="#dc2626" />
              <HaloText x={P[0] + 10} y={P[1] + 4} fill="#dc2626" fontSize={11}>N</HaloText>
              <circle cx={I[0]} cy={I[1]} r="3.5" fill="#7c3aed" />
              <HaloText x={I[0]} y={I[1] - 9} textAnchor="middle" fill="#6d28d9" fontSize={10.5}>I</HaloText>
            </>
          )}
          {kind === 'closed_quad_loop' && (
            <>
              <line x1={A[0]} y1={A[1]} x2={B[0]} y2={B[1]} stroke="#2563eb" strokeWidth="2.4" markerEnd={`url(#arr-blue-${uid})`} />
              <line x1={B[0]} y1={B[1]} x2={C[0]} y2={C[1]} stroke="#059669" strokeWidth="2.4" markerEnd={`url(#arr-emerald-${uid})`} />
              <line x1={C[0]} y1={C[1]} x2={D[0]} y2={D[1]} stroke="#d97706" strokeWidth="2.4" markerEnd={`url(#arr-amber-${uid})`} />
              <line x1={D[0]} y1={D[1]} x2={A[0]} y2={A[1]} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
              <HaloText x={190} y={120} textAnchor="middle" fill="#475569" fontSize={10.5}>AB + BC + CD + DA = 0</HaloText>
            </>
          )}
          {[
            { p: A, l: 'A', dx: -14, dy: 10 },
            { p: B, l: 'B', dx: -12, dy: -6 },
            { p: C, l: 'C', dx: 10, dy: -6 },
            { p: D, l: 'D', dx: 10, dy: 12 },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.p[0]} cy={v.p[1]} r="3.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.p[0] + v.dx} y={v.p[1] + v.dy} fontSize={12}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'segment_ratio') {
    const ax = 54, ay = 152, bx = 318, by = 152;
    // KA + 2KB = 0 => AK = (2/3)AB
    const kx = ax + ((bx - ax) * 2) / 3, ky = ay;
    const ox = 170, oy = 42;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 190" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#334155" strokeWidth="2.4" />
          <line x1={ox} y1={oy} x2={ax + 2} y2={ay - 2} stroke="#2563eb" strokeWidth="1.8" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={ox} y1={oy} x2={bx - 2} y2={by - 2} stroke="#059669" strokeWidth="1.8" markerEnd={`url(#arr-emerald-${uid})`} />
          <line x1={ox} y1={oy} x2={kx} y2={ky - 3} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
          {/* 1/3 tick */}
          <line x1={ax + (bx - ax) / 3} y1={ay - 5} x2={ax + (bx - ax) / 3} y2={ay + 5} stroke="#64748b" strokeWidth="1.5" />
          <HaloText x={(ax + kx) / 2} y={ay + 19} textAnchor="middle" fill="#2563eb" fontSize={10}>2 phần (AK = 2KB)</HaloText>
          <HaloText x={(kx + bx) / 2} y={ay + 19} textAnchor="middle" fill="#059669" fontSize={10}>1 phần</HaloText>
          {[
            { x: ax, y: ay, l: 'A', dx: -12, dy: 5 },
            { x: bx, y: by, l: 'B', dx: 10, dy: 5 },
            { x: kx, y: ky, l: 'K', dx: 6, dy: -10, col: '#dc2626' },
            { x: ox, y: oy, l: 'O', dx: 0, dy: -10, col: '#4f46e5' },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.x} cy={v.y} r="4" fill={v.col || '#0f172a'} stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.x + v.dx} y={v.y + v.dy} fill={v.col || '#0f172a'} fontSize={11.5}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'parallelogram_ext_M' || kind === 'parallelogram_mid_BC' || kind === 'parallelogram_eq') {
    const ax = 48, ay = 168, bx = 178, by = 168, dx = 104, dy = 66, cx = bx + (dx - ax), cy = dy;
    const mx = kind === 'parallelogram_ext_M' ? cx + (cx - dx) : (bx + cx) / 2;
    const my = kind === 'parallelogram_ext_M' ? cy : (by + cy) / 2;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 380 205" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="rgba(37, 99, 235, 0.06)" stroke="#64748b" strokeWidth="1.6" />
          {kind === 'parallelogram_eq' && (
            <>
              <line x1={ax} y1={ay} x2={dx} y2={dy} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
              <line x1={bx} y1={by} x2={cx} y2={cy} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
              <HaloText x={190} y={194} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>BC = AD (cùng hướng & bằng nhau)</HaloText>
            </>
          )}
          {kind === 'parallelogram_mid_BC' && (
            <>
              <line x1={ax} y1={ay} x2={bx - 3} y2={by} stroke="#2563eb" strokeWidth="2.2" markerEnd={`url(#arr-blue-${uid})`} />
              <line x1={ax} y1={ay} x2={dx - 2} y2={dy + 2} stroke="#d97706" strokeWidth="2.2" markerEnd={`url(#arr-amber-${uid})`} />
              <line x1={ax} y1={ay} x2={mx - 3} y2={my + 1} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />
              <circle cx={mx} cy={my} r="4" fill="#dc2626" />
              <HaloText x={mx + 10} y={my + 4} fill="#dc2626" fontSize={11.5}>M</HaloText>
            </>
          )}
          {kind === 'parallelogram_ext_M' && (
            <>
              <line x1={cx} y1={cy} x2={mx} y2={my} stroke="#059669" strokeWidth="2" strokeDasharray="4 3" />
              <line x1={ax} y1={ay} x2={cx - 3} y2={cy + 2} stroke="#2563eb" strokeWidth="2.2" markerEnd={`url(#arr-blue-${uid})`} />
              <line x1={bx} y1={by} x2={mx - 3} y2={my + 2} stroke="#dc2626" strokeWidth="2.4" markerEnd={`url(#arr-rose-${uid})`} />
              <circle cx={mx} cy={my} r="4" fill="#dc2626" />
              <HaloText x={mx + 6} y={my - 8} fill="#dc2626" fontSize={11.5}>M</HaloText>
              <HaloText x={210} y={194} textAnchor="middle" fill="#047857" fontSize={10}>BM = AC ⇒ C là trung điểm DM</HaloText>
            </>
          )}
          {[
            { x: ax, y: ay, l: 'A', dx: -13, dy: 10 },
            { x: bx, y: by, l: 'B', dx: 8, dy: 12 },
            { x: cx, y: cy, l: 'C', dx: 6, dy: -8 },
            { x: dx, y: dy, l: 'D', dx: -12, dy: -6 },
          ].map((v) => (
            <g key={v.l}>
              <circle cx={v.x} cy={v.y} r="3.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
              <HaloText x={v.x + v.dx} y={v.y + v.dy} fontSize={11.5}>{v.l}</HaloText>
            </g>
          ))}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'collinear_angle') {
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 165" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <SvgSharedDefs uid={uid} />
          <HaloText x={20} y={32} fill="#1d4ed8" fontSize={10.5}>a) Cùng hướng (góc 0°, cos 0° = 1):</HaloText>
          <line x1={30} y1={56} x2={165} y2={56} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={205} y1={56} x2={320} y2={56} stroke="#059669" strokeWidth="2.6" markerEnd={`url(#arr-emerald-${uid})`} />
          <HaloText x={95} y={48} textAnchor="middle" fill="#2563eb" fontSize={10.5}>u</HaloText>
          <HaloText x={260} y={48} textAnchor="middle" fill="#059669" fontSize={10.5}>v</HaloText>

          <HaloText x={20} y={108} fill="#b91c1c" fontSize={10.5}>b) Ngược hướng (góc 180°, cos 180° = -1):</HaloText>
          <line x1={30} y1={134} x2={165} y2={134} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
          <line x1={320} y1={134} x2={205} y2={134} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />
          <HaloText x={95} y={126} textAnchor="middle" fill="#2563eb" fontSize={10.5}>u</HaloText>
          <HaloText x={260} y={126} textAnchor="middle" fill="#dc2626" fontSize={10.5}>v</HaloText>
        </svg>
      </DiagramFrame>
    );
  }

  // Default exact 1:1 square variants (square_center, square_dot, square_diff)
  const x0 = 110, y0 = 36, s = 148, x1 = x0 + s, y1 = y0 + s, ox = x0 + s / 2, oy = y0 + s / 2;
  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox="0 0 370 220" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        <rect x={x0} y={y0} width={s} height={s} fill="rgba(37, 99, 235, 0.05)" stroke="#64748b" strokeWidth="1.6" />
        <path d={rightAnglePath(x0, y0, 1, 0, 0, 1, 11)} fill="none" stroke="#64748b" strokeWidth="1.2" />
        <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#cbd5e1" strokeWidth="1.3" strokeDasharray="4 3" />
        <line x1={x1} y1={y0} x2={x0} y2={y1} stroke="#cbd5e1" strokeWidth="1.3" strokeDasharray="4 3" />
        {kind === 'square_diff' ? (
          <>
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y0} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={x0} y1={y0} x2={x0} y2={y1 - 3} stroke="#d97706" strokeWidth="2.5" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={x0} y1={y1} x2={x1 - 3} y2={y0 + 3} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />
            <HaloText x={ox + 26} y={oy - 6} fill="#dc2626" fontSize={10}>DB = AB - AD</HaloText>
          </>
        ) : (
          <>
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y0} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={x0} y1={y0} x2={x0} y2={y1 - 3} stroke="#d97706" strokeWidth="2.5" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={x0} y1={y0} x2={x1 - 3} y2={y1 - 3} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
          </>
        )}
        <circle cx={ox} cy={oy} r="3.6" fill="#4f46e5" />
        <HaloText x={ox + 9} y={oy - 6} fill="#4f46e5" fontSize={10.5}>O</HaloText>
        <HaloText x={ox} y={y0 - 10} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>a</HaloText>
        {[
          { x: x0, y: y0, l: 'A', dx: -13, dy: -5 },
          { x: x1, y: y0, l: 'B', dx: 10, dy: -5 },
          { x: x1, y: y1, l: 'C', dx: 10, dy: 14 },
          { x: x0, y: y1, l: 'D', dx: -13, dy: 14 },
        ].map((v) => (
          <g key={v.l}>
            <circle cx={v.x} cy={v.y} r="3.8" fill="#0f172a" stroke="#ffffff" strokeWidth="1.3" />
            <HaloText x={v.x + v.dx} y={v.y + v.dy} fontSize={12}>{v.l}</HaloText>
          </g>
        ))}
      </svg>
    </DiagramFrame>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. EXACT COMBINATORICS & PROBABILITY DIAGRAMS (Slots, Dice Grid, Groups)   */
/* -------------------------------------------------------------------------- */
export const ExactCombinatoricsProbSVG: React.FC<{
  kind: 'digit_slots' | 'seating' | 'group_select' | 'dice_grid' | 'coin_tree';
  slots?: { label: string; count: string }[];
  groups?: { label: string; total: number; pick?: string; color: string }[];
  diceHighlight?: (i: number, j: number) => boolean;
  diceLegend?: string;
  note?: string;
  compact?: boolean;
}> = ({ kind, slots = [], groups = [], diceHighlight, diceLegend, note, compact }) => {
  const uid = useId().replace(/:/g, '');

  if (kind === 'digit_slots' || kind === 'seating') {
    const n = slots.length;
    const boxW = Math.min(64, Math.floor(310 / Math.max(n, 1)) - 10);
    const totalW = n * boxW + (n - 1) * 14;
    const startX = (370 - totalW) / 2;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 135" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          {slots.map((s, i) => {
            const x = startX + i * (boxW + 14);
            return (
              <g key={i}>
                <rect x={x} y={34} width={boxW} height={46} rx="8" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.8" />
                <HaloText x={x + boxW / 2} y={24} textAnchor="middle" fill="#475569" fontSize={10}>{s.label}</HaloText>
                <HaloText x={x + boxW / 2} y={62} textAnchor="middle" fill="#1d4ed8" fontSize={11.5}>{s.count}</HaloText>
                {i < n - 1 && (
                  <HaloText x={x + boxW + 7} y={62} textAnchor="middle" fill="#64748b" fontSize={13}>×</HaloText>
                )}
              </g>
            );
          })}
          <HaloText x={185} y={112} textAnchor="middle" fill="#047857" fontSize={10}>
            {kind === 'seating' ? 'Quy tắc nhân (Hoán vị n!)' : 'Quy tắc nhân theo từng vị trí chữ số'}
          </HaloText>
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'group_select') {
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 145" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          {groups.map((g, idx) => {
            const boxW = Math.floor(320 / Math.max(groups.length, 1)) - 12;
            const x = 25 + idx * (boxW + 12);
            const dots = Math.min(g.total, 10);
            return (
              <g key={idx}>
                <rect x={x} y={18} width={boxW} height={108} rx="12" fill="#f8fafc" stroke={g.color} strokeWidth="1.8" />
                <HaloText x={x + boxW / 2} y={38} textAnchor="middle" fill={g.color} fontSize={11}>{g.label}</HaloText>
                {Array.from({ length: dots }).map((_, di) => {
                  const col = di % 5;
                  const row = Math.floor(di / 5);
                  return (
                    <circle
                      key={di}
                      cx={x + boxW / 2 - ((Math.min(dots, 5) - 1) * 14) / 2 + col * 14}
                      cy={60 + row * 16}
                      r="4.5"
                      fill={g.color}
                      fillOpacity={0.85}
                    />
                  );
                })}
                {g.pick && (
                  <HaloText x={x + boxW / 2} y={112} textAnchor="middle" fill="#0f172a" fontSize={10}>
                    {g.pick}
                  </HaloText>
                )}
              </g>
            );
          })}
        </svg>
      </DiagramFrame>
    );
  }

  if (kind === 'dice_grid') {
    const cell = 28;
    const x0 = 96;
    const y0 = 28;
    return (
      <DiagramFrame compact={compact} note={note}>
        <svg viewBox="0 0 370 226" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
          <HaloText x={x0 + 3 * cell} y={16} textAnchor="middle" fill="#1e293b" fontSize={10}>Xúc xắc 2 (1 → 6)</HaloText>
          <HaloText x={44} y={y0 + 3 * cell} textAnchor="middle" fill="#1e293b" fontSize={10}>Xúc xắc 1</HaloText>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <g key={i}>
              <HaloText x={x0 + (i - 0.5) * cell} y={y0 + 184} textAnchor="middle" fill="#64748b" fontSize={9.5}>{i}</HaloText>
              <HaloText x={x0 - 10} y={y0 + (i - 0.5) * cell + 3} textAnchor="end" fill="#64748b" fontSize={9.5}>{i}</HaloText>
              {[1, 2, 3, 4, 5, 6].map((j) => {
                const hit = diceHighlight ? diceHighlight(i, j) : false;
                return (
                  <g key={`${i}-${j}`}>
                    <rect
                      x={x0 + (j - 1) * cell}
                      y={y0 + (i - 1) * cell}
                      width={cell - 2}
                      height={cell - 2}
                      rx="4"
                      fill={hit ? '#dcfce7' : '#f8fafc'}
                      stroke={hit ? '#059669' : '#cbd5e1'}
                      strokeWidth={hit ? '1.6' : '1'}
                    />
                    <text
                      x={x0 + (j - 0.5) * cell - 1}
                      y={y0 + (i - 0.5) * cell + 3}
                      textAnchor="middle"
                      fontSize="8.5"
                      fontWeight={hit ? 700 : 500}
                      fill={hit ? '#065f46' : '#64748b'}
                    >
                      {i},{j}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
          {diceLegend && (
            <HaloText x={185} y={221} textAnchor="middle" fill="#059669" fontSize={9.5}>{diceLegend}</HaloText>
          )}
        </svg>
      </DiagramFrame>
    );
  }

  // Exact 3-coin-flip tree (Bài 9.1 / mcq-14)
  const leaves = ['NNN', 'NNS', 'NSN', 'NSS', 'SNN', 'SNS', 'SSN', 'SSS'];
  return (
    <DiagramFrame compact={compact} note={note}>
      <svg viewBox="0 0 370 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
        <SvgSharedDefs uid={uid} />
        {[0, 1].map((a) => {
          const y1 = a === 0 ? 58 : 158;
          return (
            <g key={a}>
              <line x1={38} y1={108} x2={112} y2={y1} stroke="#2563eb" strokeWidth="1.6" />
              {[0, 1].map((b) => {
                const y2 = y1 + (b === 0 ? -25 : 25);
                return (
                  <g key={b}>
                    <line x1={112} y1={y1} x2={194} y2={y2} stroke="#059669" strokeWidth="1.5" />
                    {[0, 1].map((c) => {
                      const idx = a * 4 + b * 2 + c;
                      const y3 = y2 + (c === 0 ? -12 : 12);
                      const isTwoN = leaves[idx].split('').filter((ch) => ch === 'N').length === 2;
                      return (
                        <g key={c}>
                          <line x1={194} y1={y2} x2={276} y2={y3} stroke={isTwoN ? '#dc2626' : '#94a3b8'} strokeWidth={isTwoN ? '1.9' : '1.2'} />
                          <circle cx={276} cy={y3} r="3" fill={isTwoN ? '#dc2626' : '#64748b'} />
                          <HaloText x={286} y={y3 + 3.5} fill={isTwoN ? '#b91c1c' : '#475569'} fontSize={9.5}>
                            {leaves[idx]} {isTwoN ? '✓' : ''}
                          </HaloText>
                        </g>
                      );
                    })}
                    <circle cx={194} cy={y2} r="3.2" fill="#059669" />
                  </g>
                );
              })}
              <circle cx={112} cy={y1} r="4" fill="#2563eb" />
              <HaloText x={112} y={y1 - 8} textAnchor="middle" fill="#1d4ed8" fontSize={9.5}>{a === 0 ? 'N' : 'S'}</HaloText>
            </g>
          );
        })}
        <circle cx={38} cy={108} r="4.5" fill="#0f172a" />
        <HaloText x={22} y={112} textAnchor="middle" fontSize={10}>Ω</HaloText>
      </svg>
    </DiagramFrame>
  );
};
