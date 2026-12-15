import React, { useId } from 'react';

export interface LinearEquationSpec {
  /** Hệ số a, b, c trong phương trình ax + by = c */
  a: number;
  b: number;
  c: number;
  label?: string;
  color?: string;
  dashed?: boolean;
}

export interface PlotPointSpec {
  x: number;
  y: number;
  label: string;
  color?: string;
  labelOffset?: [number, number];
}

export interface CoordinateLineSystemProps {
  lines?: LinearEquationSpec[];
  points?: PlotPointSpec[];
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
  title?: string;
  note?: string;
  compact?: boolean;
}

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

/**
 * Thành phần SVG vẽ hệ trục tọa độ Oxy, các đường thẳng ax + by = c và giao điểm.
 * Thiết kế đồng bộ chuẩn với ExactCoordinatePlaneSVG trong dự án Toán 10.
 */
export const CoordinateLineSystemSVG: React.FC<CoordinateLineSystemProps> = ({
  lines = [],
  points = [],
  xMin = -4,
  xMax = 6,
  yMin = -4,
  yMax = 5,
  title,
  note,
  compact = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const W = 380;
  const H = 260;
  const pad = 26;
  const plotW = W - 2 * pad;
  const plotH = H - 2 * pad;

  const scaleX = plotW / (xMax - xMin);
  const scaleY = plotH / (yMax - yMin);
  const scale = Math.min(scaleX, scaleY);

  const cx = (xMin + xMax) / 2;
  const cy = (yMin + yMax) / 2;

  const toX = (x: number) => W / 2 + (x - cx) * scale;
  const toY = (y: number) => H / 2 - (y - cy) * scale;

  const ox = toX(0);
  const oy = toY(0);

  const xTicks: number[] = [];
  for (let x = Math.ceil(xMin); x <= Math.floor(xMax); x++) {
    if (x !== 0) xTicks.push(x);
  }
  const yTicks: number[] = [];
  for (let y = Math.ceil(yMin); y <= Math.floor(yMax); y++) {
    if (y !== 0) yTicks.push(y);
  }

  /** Cắt đoạn đường thẳng ax + by = c nằm gọn trong khung [xMin, xMax] x [yMin, yMax] */
  const clipLine = (a: number, b: number, c: number): [[number, number], [number, number]] | null => {
    const candidates: [number, number][] = [];
    const eps = 1e-9;

    if (Math.abs(b) > eps) {
      const yAtMin = (c - a * xMin) / b;
      if (yAtMin >= yMin - eps && yAtMin <= yMax + eps) candidates.push([xMin, yAtMin]);
      const yAtMax = (c - a * xMax) / b;
      if (yAtMax >= yMin - eps && yAtMax <= yMax + eps) candidates.push([xMax, yAtMax]);
    }
    if (Math.abs(a) > eps) {
      const xAtMin = (c - b * yMin) / a;
      if (xAtMin > xMin + eps && xAtMin < xMax - eps) candidates.push([xAtMin, yMin]);
      const xAtMax = (c - b * yMax) / a;
      if (xAtMax > xMin + eps && xAtMax < xMax - eps) candidates.push([xAtMax, yMax]);
    }

    if (candidates.length < 2) return null;
    return [candidates[0], candidates[candidates.length - 1]];
  };

  return (
    <div className="my-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      {title && (
        <div className="mb-1.5 text-xs font-semibold text-slate-700">{title}</div>
      )}
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={`w-full ${compact ? 'max-h-52' : 'max-h-72'} select-none`}
        role="img"
        aria-label={title || 'Hình vẽ hệ trục tọa độ Oxy'}
      >
        <defs>
          <marker
            id={`arrow-${uid}`}
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#334155" />
          </marker>
          <clipPath id={`clip-${uid}`}>
            <rect x={pad} y={pad} width={plotW} height={plotH} rx={4} />
          </clipPath>
        </defs>

        {/* Nền và lưới tọa độ */}
        <rect x={pad} y={pad} width={plotW} height={plotH} fill="#f8fafc" rx={4} />
        <g clipPath={`url(#clip-${uid})`}>
          {xTicks.map((x) => (
            <line
              key={`gx-${x}`}
              x1={toX(x)}
              y1={pad}
              x2={toX(x)}
              y2={H - pad}
              stroke="#e2e8f0"
              strokeWidth={1}
            />
          ))}
          {yTicks.map((y) => (
            <line
              key={`gy-${y}`}
              x1={pad}
              y1={toY(y)}
              x2={W - pad}
              y2={toY(y)}
              stroke="#e2e8f0"
              strokeWidth={1}
            />
          ))}

          {/* Các đường thẳng ax + by = c */}
          {lines.map((ln, idx) => {
            const seg = clipLine(ln.a, ln.b, ln.c);
            if (!seg) return null;
            const [[x1, y1], [x2, y2]] = seg;
            const strokeColor = ln.color || (idx === 0 ? '#2563eb' : '#d97706');
            const midX = toX((x1 + x2) / 2);
            const midY = toY((y1 + y2) / 2);

            return (
              <g key={`line-${idx}`}>
                <line
                  x1={toX(x1)}
                  y1={toY(y1)}
                  x2={toX(x2)}
                  y2={toY(y2)}
                  stroke={strokeColor}
                  strokeWidth={2.2}
                  strokeDasharray={ln.dashed ? '6 4' : undefined}
                />
                {ln.label && (
                  <HaloText
                    x={Math.min(W - pad - 8, Math.max(pad + 8, midX + 6))}
                    y={Math.min(H - pad - 8, Math.max(pad + 14, midY - 8))}
                    fill={strokeColor}
                    fontSize={10.5}
                    fontWeight={700}
                  >
                    {ln.label}
                  </HaloText>
                )}
              </g>
            );
          })}
        </g>

        {/* Trục hoành Ox và trục tung Oy */}
        {oy >= pad && oy <= H - pad && (
          <>
            <line
              x1={pad}
              y1={oy}
              x2={W - pad + 8}
              y2={oy}
              stroke="#334155"
              strokeWidth={1.6}
              markerEnd={`url(#arrow-${uid})`}
            />
            <HaloText x={W - pad + 4} y={oy - 7} fill="#0f172a" fontSize={11} fontStyle="italic">
              x
            </HaloText>
          </>
        )}

        {ox >= pad && ox <= W - pad && (
          <>
            <line
              x1={ox}
              y1={H - pad}
              x2={ox}
              y2={pad - 8}
              stroke="#334155"
              strokeWidth={1.6}
              markerEnd={`url(#arrow-${uid})`}
            />
            <HaloText x={ox + 7} y={pad - 2} fill="#0f172a" fontSize={11} fontStyle="italic">
              y
            </HaloText>
          </>
        )}

        {/* Vạch chia số trên trục */}
        {xTicks.map((x) => {
          const px = toX(x);
          if (px < pad + 6 || px > W - pad - 10) return null;
          const yBase = Math.min(H - pad, Math.max(pad, oy));
          return (
            <g key={`tx-${x}`}>
              <line x1={px} y1={yBase - 3} x2={px} y2={yBase + 3} stroke="#475569" strokeWidth={1.2} />
              <HaloText x={px} y={yBase + 13} fill="#475569" fontSize={9.5} fontWeight={600} textAnchor="middle">
                {x}
              </HaloText>
            </g>
          );
        })}

        {yTicks.map((y) => {
          const py = toY(y);
          if (py < pad + 10 || py > H - pad - 6) return null;
          const xBase = Math.min(W - pad, Math.max(pad, ox));
          return (
            <g key={`ty-${y}`}>
              <line x1={xBase - 3} y1={py} x2={xBase + 3} y2={py} stroke="#475569" strokeWidth={1.2} />
              <HaloText x={xBase - 7} y={py + 3.5} fill="#475569" fontSize={9.5} fontWeight={600} textAnchor="end">
                {y}
              </HaloText>
            </g>
          );
        })}

        {/* Gốc tọa độ O */}
        {ox >= pad && ox <= W - pad && oy >= pad && oy <= H - pad && (
          <HaloText x={ox - 10} y={oy + 13} fill="#0f172a" fontSize={10.5} fontWeight={700}>
            O
          </HaloText>
        )}

        {/* Các điểm đặc biệt và giao điểm */}
        {points.map((pt, idx) => {
          const px = toX(pt.x);
          const py = toY(pt.y);
          const ptColor = pt.color || '#dc2626';
          const [dx, dy] = pt.labelOffset || [8, -7];
          return (
            <g key={`pt-${idx}`}>
              {/* Đường gióng nét đứt tới hai trục */}
              {ox >= pad && ox <= W - pad && oy >= pad && oy <= H - pad && (
                <>
                  <line
                    x1={px}
                    y1={py}
                    x2={px}
                    y2={oy}
                    stroke={ptColor}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    opacity={0.55}
                  />
                  <line
                    x1={px}
                    y1={py}
                    x2={ox}
                    y2={py}
                    stroke={ptColor}
                    strokeWidth={1}
                    strokeDasharray="3 3"
                    opacity={0.55}
                  />
                </>
              )}
              <circle cx={px} cy={py} r={4} fill={ptColor} stroke="#ffffff" strokeWidth={1.5} />
              <HaloText x={px + dx} y={py + dy} fill={ptColor} fontSize={10.5} fontWeight={700}>
                {pt.label}
              </HaloText>
            </g>
          );
        })}
      </svg>
      {note && <p className="mt-1.5 text-xs text-slate-600">{note}</p>}
    </div>
  );
};

/**
 * Ánh xạ hình vẽ SVG cho từng bài tập SGK Chương I – Toán 9 Tập 1
 */
export function renderToan9Chuong1Diagram(
  exerciseNumber: string,
  compact = false
): React.ReactNode | null {
  const num = exerciseNumber.trim();

  if (num === 'Bài 1.3 SGK') {
    return (
      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <CoordinateLineSystemSVG
          compact={compact}
          title="a) 2x - y = 3"
          xMin={-2}
          xMax={4}
          yMin={-4}
          yMax={3}
          lines={[{ a: 2, b: -1, c: 3, label: '2x - y = 3', color: '#2563eb' }]}
          points={[
            { x: 0, y: -3, label: 'A(0; -3)', color: '#dc2626', labelOffset: [8, 4] },
            { x: 1.5, y: 0, label: 'B(1,5; 0)', color: '#dc2626', labelOffset: [6, -8] },
          ]}
          note="Đường thẳng đi qua A(0; -3) và B(1,5; 0)."
        />
        <CoordinateLineSystemSVG
          compact={compact}
          title="b) 0x + 2y = -4 (y = -2)"
          xMin={-3}
          xMax={3}
          yMin={-4}
          yMax={2}
          lines={[{ a: 0, b: 1, c: -2, label: 'y = -2', color: '#059669' }]}
          points={[{ x: 0, y: -2, label: '(0; -2)', color: '#059669', labelOffset: [8, -6] }]}
          note="Đường thẳng song song trục Ox, qua (0; -2)."
        />
        <CoordinateLineSystemSVG
          compact={compact}
          title="c) 3x + 0y = 5 (x = 5/3)"
          xMin={-2}
          xMax={4}
          yMin={-3}
          yMax={3}
          lines={[{ a: 3, b: 0, c: 5, label: 'x = 5/3', color: '#d97706' }]}
          points={[{ x: 5 / 3, y: 0, label: '(5/3; 0)', color: '#d97706', labelOffset: [6, -8] }]}
          note="Đường thẳng song song trục Oy, qua (5/3; 0)."
        />
      </div>
    );
  }

  if (num === 'Bài 1.5 SGK') {
    return (
      <CoordinateLineSystemSVG
        compact={compact}
        title="Minh họa nghiệm của hệ phương trình (Bài 1.5c SGK)"
        xMin={-2}
        xMax={6}
        yMin={-5}
        yMax={4}
        lines={[
          { a: 5, b: 4, c: 8, label: '5x + 4y = 8', color: '#2563eb' },
          { a: 3, b: 5, c: -3, label: '3x + 5y = -3', color: '#d97706' },
        ]}
        points={[
          { x: 0, y: 2, label: '(0; 2)', color: '#2563eb', labelOffset: [8, -6] },
          { x: 4, y: -3, label: 'M(4; -3)', color: '#059669', labelOffset: [6, 12] },
        ]}
        note="Hai đường thẳng cắt nhau tại M(4; -3), nên (4; -3) là nghiệm duy nhất của hệ."
      />
    );
  }

  if (num.startsWith('Bài 1.20 SGK')) {
    return (
      <CoordinateLineSystemSVG
        compact={compact}
        title="Đường thẳng 4x - 3y = -1 và các điểm A, B, C, D (Bài 1.20 SGK)"
        xMin={-2}
        xMax={6}
        yMin={-2}
        yMax={7}
        lines={[{ a: 4, b: -3, c: -1, label: '4x - 3y = -1', color: '#2563eb' }]}
        points={[
          { x: 2, y: 3, label: 'C(2; 3)', color: '#059669', labelOffset: [8, -4] },
          { x: -1, y: -1, label: 'D(-1; -1)', color: '#059669', labelOffset: [8, 10] },
          { x: 1, y: 2, label: 'A(1; 2)', color: '#dc2626', labelOffset: [-42, -6] },
          { x: 5, y: 6, label: 'B(5; 6)', color: '#dc2626', labelOffset: [-42, -6] },
        ]}
        note="Đường thẳng 4x - 3y = -1 đi qua hai điểm C(2; 3) và D(-1; -1)."
      />
    );
  }

  return null;
}
