import React, { useId } from 'react';
import {
  DiagramFrame,
  HaloText,
  SvgSharedDefs,
  arcPath,
  rightAnglePath,
} from './geometryPrimitives';

export type RealWorldSceneId =
  | 'ship_s70e_drift' // Bài 3.8 SGK
  | 'mountain_tunnel_abcd' // Bài 3.11 SGK
  | 'ship_n20e_bearing' // Bài tập thực tế 4.3
  | 'two_forces_120_3_2' // Bài 4.9 SGK
  | 'two_boats_river' // Bài 4.10 SGK
  | 'three_forces_eq_100' // Bài tập thực tế 4.5 / short-c4-3
  | 'three_forces_perp_120' // Bài 4.15 SGK
  | 'pull_crate_50m_60deg' // Bài tập thực tế 4.12 / short-c4-8
  | 'airplane_wind_45deg' // Bài tập thực tế 4.13
  | 'chessboard_knight_1_2' // Bài 4.20 SGK
  | 'lake_power_poles' // Bài tập thực tế 4.11 / essay-c4-5
  | 'car_ramp_15deg' // Bài tập thực tế 4.31
  | 'canoe_perp_river' // mcq-c4-23
  | 'two_forces_perp_60_80' // short-c4-2
  | 'ball_trajectory_6_8' // Bài 6.8 SGK
  | 'parabolic_gate_6_25' // Bài 6.25 SGK
  | 'semi_ellipse_tunnel' // Bài CĐ 3.1
  | 'satellite_dish_1_2m' // Bài CĐ 3.2
  | 'telescope_mirror_60cm'; // Bài CĐ ÔN.4

export const RealWorldDiagramSVG: React.FC<{
  scene: RealWorldSceneId;
  compact?: boolean;
}> = ({ scene, compact }) => {
  const uid = useId().replace(/:/g, '');

  switch (scene) {
    /* Bài 3.8 SGK: Tàu đi hướng S70°E dài 105km (A->B), trôi hướng Nam 16km (B->C) */
    case 'ship_s70e_drift': {
      // Exact angles: S70°E means 20° below East (+x)
      const ax = 68, ay = 62;
      const abLen = 215;
      const rad = (20 * Math.PI) / 180;
      const bx = ax + abLen * Math.cos(rad);
      const by = ay + abLen * Math.sin(rad);
      const cx = bx;
      const cy = by + 56; // scaled clearly while keeping BC << AB
      return (
        <DiagramFrame
          compact={compact}
          note="Mô hình Bài 3.8: $AB = 105\\text{ km}$ theo hướng $S70^\\circ E$, $BC = 16\\text{ km}$ theo hướng Nam $\\Rightarrow \\widehat{ABC} = 110^\\circ$, $AC \\approx 111{,}5\\text{ km}$."
        >
          <svg viewBox="0 0 380 230" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {/* Compass axes at A */}
            <line x1={ax} y1={24} x2={ax} y2={165} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={38} y1={ay} x2={135} y2={ay} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <HaloText x={ax} y={18} textAnchor="middle" fill="#64748b" fontSize={9.5}>Bắc (N)</HaloText>
            <HaloText x={ax} y={178} textAnchor="middle" fill="#64748b" fontSize={9.5}>Nam (S)</HaloText>
            <HaloText x={144} y={ay + 3} fill="#64748b" fontSize={9.5}>Đông (E)</HaloText>

            {/* South reference line at B */}
            <line x1={bx} y1={by - 38} x2={bx} y2={cy + 16} stroke="#cbd5e1" strokeWidth="1.1" strokeDasharray="3 3" />

            {/* Triangle ABC */}
            <polygon points={`${ax},${ay} ${bx},${by} ${cx},${cy}`} fill="rgba(37, 99, 235, 0.08)" />
            <line x1={ax} y1={ay} x2={bx - 3} y2={by - 1} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={bx} y1={by} x2={cx} y2={cy - 3} stroke="#d97706" strokeWidth="2.5" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ax} y1={ay} x2={cx} y2={cy} stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />

            {/* Angle 70° from South to AB */}
            <path d={arcPath(ax, ay, 30, rad, Math.PI / 2, 1)} fill="rgba(37, 99, 235, 0.14)" stroke="#2563eb" strokeWidth="1.5" />
            <HaloText x={ax + 24} y={ay + 40} fill="#1d4ed8" fontSize={9.5}>70°</HaloText>

            {/* Angle 110° at B */}
            <path d={arcPath(bx, by, 22, Math.PI / 2, Math.PI + rad, 1)} fill="rgba(217, 119, 6, 0.16)" stroke="#d97706" strokeWidth="1.5" />
            <HaloText x={bx - 34} y={by + 20} fill="#b45309" fontSize={9.5}>110°</HaloText>

            {/* Labels */}
            <HaloText x={(ax + bx) / 2 + 6} y={(ay + by) / 2 - 10} textAnchor="middle" fill="#1d4ed8" fontSize={10}>AB = 105 km</HaloText>
            <HaloText x={bx + 10} y={(by + cy) / 2 + 4} fill="#b45309" fontSize={10}>BC = 16 km</HaloText>
            <HaloText x={(ax + cx) / 2 - 10} y={(ay + cy) / 2 + 18} textAnchor="middle" fill="#dc2626" fontSize={10}>AC ≈ 111,5 km</HaloText>

            <circle cx={ax} cy={ay} r="4.5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 12} y={ay - 8} textAnchor="end" fontSize={11.5}>A (Cảng)</HaloText>
            <circle cx={bx} cy={by} r="4.2" fill="#2563eb" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx + 9} y={by - 4} fill="#1d4ed8" fontSize={11.5}>B</HaloText>
            <circle cx={cx} cy={cy} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={cx + 9} y={cy + 6} fill="#b91c1c" fontSize={11}>C (Đảo)</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 3.11 SGK: Đường vòng tránh núi A -> B -> C -> D (AB=8, BC=6, CD=12, ∠B=105°, ∠C=135°) & hầm thẳng AD */
    case 'mountain_tunnel_abcd': {
      // Exact planar coordinates (km -> px, scale = 15):
      // Put B=(0,0), C=(6,0). ∠B = 105° => A at 8*(cos 105°, sin 105°) = (-2.07, 7.73) — wait let's orient A left, D right!
      // Orient BC horizontally at top of mountain: B=(0,0), C=(6,0)
      // ∠ABC = 105° downward-left: direction from B to A is 180°+75°? Wait: interior angle at B between BA and BC (+x) is 105° going DOWN (negative y in math):
      // A = B + 8*(cos(-105°), sin(-105°)) = (-2.07, -7.73)
      // Interior angle at C between CB (-x, 180°) and CD is 135° going DOWN:
      // direction CD = 180° + 135° = 315° = -45° -> D = C + 12*(cos(-45°), sin(-45°)) = (6 + 8.49, -8.49) = (14.49, -8.49)
      // Check AD = hypot(16.56, -0.76) = 16.58 km!! EXACT MATCH WITH SOLUTION (16.57 km)!!
      const ptsWorld: Record<'A' | 'B' | 'C' | 'D', [number, number]> = {
        A: [-2.07, -7.73],
        B: [0, 0],
        C: [6, 0],
        D: [14.49, -8.49],
      };
      const scale = 16.5;
      const mapP = ([x, y]: [number, number]): [number, number] => [78 + x * scale, 52 - y * scale];
      const A = mapP(ptsWorld.A);
      const B = mapP(ptsWorld.B);
      const C = mapP(ptsWorld.C);
      const D = mapP(ptsWorld.D);
      return (
        <DiagramFrame
          compact={compact}
          note="Mô hình Bài 3.11 đúng tỉ lệ: đường cũ $AB + BC + CD = 8 + 6 + 12 = 26\\text{ km}$; đường hầm thẳng $AD \\approx 16{,}57\\text{ km}$ (giảm $9{,}43\\text{ km}$)."
        >
          <svg viewBox="0 0 380 225" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {/* Mountain silhouette between road and tunnel */}
            <path
              d={`M ${A[0] + 24} ${A[1] - 4} Q 130 82 175 118 Q 225 78 278 ${D[1] - 4} Z`}
              fill="rgba(148, 163, 184, 0.22)"
              stroke="#94a3b8"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <HaloText x={182} y={142} textAnchor="middle" fill="#64748b" fontSize={9.5}>Núi</HaloText>

            {/* Diagonal AC (auxiliary construction) */}
            <line x1={A[0]} y1={A[1]} x2={C[0]} y2={C[1]} stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
            <HaloText x={(A[0] + C[0]) / 2 - 8} y={(A[1] + C[1]) / 2} fill="#64748b" fontSize={9}>AC ≈ 11,17</HaloText>

            {/* Winding road A-B-C-D */}
            <polyline
              points={`${A} ${B} ${C} ${D}`}
              fill="none"
              stroke="#2563eb"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Straight tunnel AD */}
            <line x1={A[0]} y1={A[1]} x2={D[0]} y2={D[1]} stroke="#dc2626" strokeWidth="2.6" strokeDasharray="6 3" />

            {/* Exact angle arcs: 105° at B and 135° at C */}
            <path
              d={arcPath(B[0], B[1], 18, Math.atan2(C[1] - B[1], C[0] - B[0]), Math.atan2(A[1] - B[1], A[0] - B[0]), 1)}
              fill="rgba(217, 119, 6, 0.16)"
              stroke="#d97706"
              strokeWidth="1.5"
            />
            <HaloText x={B[0] + 18} y={B[1] + 24} fill="#d97706" fontSize={9.5}>105°</HaloText>
            <path
              d={arcPath(C[0], C[1], 18, Math.atan2(D[1] - C[1], D[0] - C[0]), Math.atan2(B[1] - C[1], B[0] - C[0]), 1)}
              fill="rgba(217, 119, 6, 0.16)"
              stroke="#d97706"
              strokeWidth="1.5"
            />
            <HaloText x={C[0] - 8} y={C[1] + 26} textAnchor="middle" fill="#d97706" fontSize={9.5}>135°</HaloText>

            {/* Lengths */}
            <HaloText x={(A[0] + B[0]) / 2 - 14} y={(A[1] + B[1]) / 2} textAnchor="end" fill="#1d4ed8" fontSize={10}>8 km</HaloText>
            <HaloText x={(B[0] + C[0]) / 2} y={B[1] - 10} textAnchor="middle" fill="#1d4ed8" fontSize={10}>6 km</HaloText>
            <HaloText x={(C[0] + D[0]) / 2 + 12} y={(C[1] + D[1]) / 2 - 4} fill="#1d4ed8" fontSize={10}>12 km</HaloText>
            <HaloText x={(A[0] + D[0]) / 2} y={D[1] + 18} textAnchor="middle" fill="#dc2626" fontSize={10.5}>Đường hầm AD ≈ 16,57 km</HaloText>

            {[
              { p: A, l: 'A', dx: -13, dy: 4 },
              { p: B, l: 'B', dx: -10, dy: -8 },
              { p: C, l: 'C', dx: 10, dy: -8 },
              { p: D, l: 'D', dx: 12, dy: 4 },
            ].map((v) => (
              <g key={v.l}>
                <circle cx={v.p[0]} cy={v.p[1]} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
                <HaloText x={v.p[0] + v.dx} y={v.p[1] + v.dy} fontSize={12}>{v.l}</HaloText>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.3: Tàu rời cảng A đi hướng N20°E với 20 km/h trong 2h -> 40 km đến B */
    case 'ship_n20e_bearing': {
      const ax = 148, ay = 182;
      const len = 135;
      const rad = (20 * Math.PI) / 180;
      const bx = ax + len * Math.sin(rad);
      const by = ay - len * Math.cos(rad);
      return (
        <DiagramFrame
          compact={compact}
          note="Tàu đi từ $A$ đến $B$ theo hướng $N20^\\circ E$ với $|\\overrightarrow{AB}| = 20 \\times 2 = 40\\text{ km}$. Ngược lại, cảng $A$ ở hướng $S20^\\circ W$ so với $B$."
        >
          <svg viewBox="0 0 360 220" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1={ax} y1={24} x2={ax} y2={205} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={80} y1={ay} x2={250} y2={ay} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            <HaloText x={ax} y={18} textAnchor="middle" fill="#64748b" fontSize={10}>Bắc (N)</HaloText>
            <HaloText x={262} y={ay + 4} fill="#64748b" fontSize={10}>Đông (E)</HaloText>

            <line x1={bx} y1={by} x2={bx} y2={by + 78} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="3 3" />
            <HaloText x={bx + 6} y={by + 82} fill="#64748b" fontSize={9}>Nam (S)</HaloText>

            <line x1={ax} y1={ay} x2={bx - 1} y2={by + 3} stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#arr-blue-${uid})`} />
            <path d={arcPath(ax, ay, 36, -Math.PI / 2, -Math.PI / 2 + rad, 1)} fill="rgba(37, 99, 235, 0.14)" stroke="#2563eb" strokeWidth="1.5" />
            <HaloText x={ax + 16} y={ay - 42} fill="#1d4ed8" fontSize={9.5}>20°</HaloText>
            <HaloText x={(ax + bx) / 2 + 24} y={(ay + by) / 2} fill="#1d4ed8" fontSize={10.5}>40 km (N20°E)</HaloText>

            <circle cx={ax} cy={ay} r="4.2" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 12} y={ay + 5} textAnchor="end" fontSize={11.5}>A (Cảng)</HaloText>
            <circle cx={bx} cy={by} r="4.2" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={bx + 10} y={by - 2} fill="#b91c1c" fontSize={11.5}>B</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 4.9 SGK: Hai lực F1=3N, F2=2N tại O tạo góc 120° -> hợp lực F = sqrt(7) N */
    case 'two_forces_120_3_2': {
      const ox = 158, oy = 162;
      const scale = 42;
      const f1x = ox + 3 * scale, f1y = oy; // (284, 162)
      const rad = (120 * Math.PI) / 180;
      const f2x = ox + 2 * scale * Math.cos(rad), f2y = oy - 2 * scale * Math.sin(rad); // (116, 89.3)
      const rx = f1x + (f2x - ox), ry = f1y + (f2y - oy); // (242, 89.3)
      return (
        <DiagramFrame
          compact={compact}
          note="Quy tắc hình bình hành: $|\\vec{F}| = \\sqrt{3^2 + 2^2 + 2\\cdot 3\\cdot 2\\cos 120^\\circ} = \\sqrt{7} \\approx 2{,}65\\text{ N}$."
        >
          <svg viewBox="0 0 360 205" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1={f1x} y1={f1y} x2={rx} y2={ry} stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
            <line x1={f2x} y1={f2y} x2={rx} y2={ry} stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />

            <line x1={ox} y1={oy} x2={f1x - 3} y2={f1y} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ox} y1={oy} x2={f2x + 2} y2={f2y + 3} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ox} y1={oy} x2={rx - 2} y2={ry + 2} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />

            <path d={arcPath(ox, oy, 26, -rad, 0, 1)} fill="rgba(217, 119, 6, 0.14)" stroke="#d97706" strokeWidth="1.5" />
            <HaloText x={ox + 8} y={oy - 32} fill="#b45309" fontSize={10}>120°</HaloText>

            <HaloText x={(ox + f1x) / 2} y={oy + 18} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>F₁ = 3 N</HaloText>
            <HaloText x={f2x - 8} y={(oy + f2y) / 2} textAnchor="end" fill="#b45309" fontSize={10.5}>F₂ = 2 N</HaloText>
            <HaloText x={rx + 8} y={ry - 4} fill="#dc2626" fontSize={10.5}>F = F₁ + F₂ (√7 N)</HaloText>

            <circle cx={ox} cy={oy} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ox - 10} y={oy + 14} textAnchor="end" fontSize={11.5}>O</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 4.10 SGK: Hai tàu xuất phát từ O sang bờ song song với cùng góc nhọn α (xuôi & ngược dòng) */
    case 'two_boats_river': {
      const ox = 185, oy = 172, topY = 44;
      return (
        <DiagramFrame
          compact={compact}
          note="Thành phần vận tốc vuông góc với bờ của cả hai tàu đều bằng $v_{\\perp} = v\\sin\\alpha$ nên hai tàu sang tới bờ bên kia cùng một lúc."
        >
          <svg viewBox="0 0 370 212" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {/* River */}
            <rect x="20" y={topY} width="330" height={oy - topY} fill="rgba(14, 165, 233, 0.08)" />
            <line x1="20" y1={topY} x2="350" y2={topY} stroke="#0284c7" strokeWidth="2.2" />
            <line x1="20" y1={oy} x2="350" y2={oy} stroke="#0284c7" strokeWidth="2.2" />
            <HaloText x={28} y={topY - 8} fill="#0369a1" fontSize={9.5}>Bờ bên kia (song song)</HaloText>
            <HaloText x={28} y={oy + 16} fill="#0369a1" fontSize={9.5}>Bờ xuất phát</HaloText>

            {/* Current vector */}
            <line x1="248" y1="68" x2="322" y2="68" stroke="#0284c7" strokeWidth="2" markerEnd={`url(#arr-blue-${uid})`} />
            <HaloText x={285} y={60} textAnchor="middle" fill="#0369a1" fontSize={9.5}>Dòng nước vₙ</HaloText>

            {/* Perpendicular component v_perp */}
            <line x1={ox} y1={oy} x2={ox} y2={92} stroke="#059669" strokeWidth="2.2" strokeDasharray="4 3" markerEnd={`url(#arr-emerald-${uid})`} />
            <HaloText x={ox + 6} y={118} fill="#047857" fontSize={9.5}>v⊥ = v·sin α</HaloText>

            {/* Boat 1 (downstream) and Boat 2 (upstream) at equal angle α */}
            <line x1={ox} y1={oy} x2={ox + 78} y2={92} stroke="#2563eb" strokeWidth="2.5" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ox} y1={oy} x2={ox - 78} y2={92} stroke="#dc2626" strokeWidth="2.5" markerEnd={`url(#arr-rose-${uid})`} />
            <HaloText x={ox + 82} y={88} fill="#1d4ed8" fontSize={10}>Tàu 1 (xuôi)</HaloText>
            <HaloText x={ox - 82} y={88} textAnchor="end" fill="#b91c1c" fontSize={10}>Tàu 2 (ngược)</HaloText>
            <HaloText x={ox + 34} y={oy - 6} fill="#1d4ed8" fontSize={9.5}>α</HaloText>
            <HaloText x={ox - 34} y={oy - 6} textAnchor="end" fill="#b91c1c" fontSize={9.5}>α</HaloText>

            <circle cx={ox} cy={oy} r="4.2" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ox} y={oy + 16} textAnchor="middle" fontSize={11}>O</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.5 / short-c4-3: 3 lực cân bằng F1 = F2 = 100N, góc 120° => F3 = 100N */
    case 'three_forces_eq_100': {
      const ax = 185, ay = 112, R = 74;
      const p1: [number, number] = [ax + R * Math.cos((-30 * Math.PI) / 180), ay + R * Math.sin((-30 * Math.PI) / 180)];
      const p2: [number, number] = [ax + R * Math.cos((-150 * Math.PI) / 180), ay + R * Math.sin((-150 * Math.PI) / 180)];
      const p3: [number, number] = [ax, ay + R]; // straight down (120° from both!)
      const res: [number, number] = [ax, ay - R]; // F1 + F2 = straight up
      return (
        <DiagramFrame
          compact={compact}
          note="Cân bằng: $\\overrightarrow{F_1} + \\overrightarrow{F_2} + \\overrightarrow{F_3} = \\vec{0}$. Với $F_1 = F_2 = 100\\text{ N}$ và góc $120^\\circ$, hợp lực $|\\overrightarrow{F_1}+\\overrightarrow{F_2}| = 100\\text{ N} \\Rightarrow |\\overrightarrow{F_3}| = 100\\text{ N}$."
        >
          <svg viewBox="0 0 370 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1={p1[0]} y1={p1[1]} x2={res[0]} y2={res[1]} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={p2[0]} y1={p2[1]} x2={res[0]} y2={res[1]} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
            <line x1={ax} y1={ay} x2={res[0]} y2={res[1] + 3} stroke="#059669" strokeWidth="2" strokeDasharray="4 3" markerEnd={`url(#arr-emerald-${uid})`} />

            <line x1={ax} y1={ay} x2={p1[0]} y2={p1[1]} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ax} y1={ay} x2={p2[0]} y2={p2[1]} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ax} y1={ay} x2={p3[0]} y2={p3[1]} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />

            <HaloText x={p1[0] + 10} y={p1[1]} fill="#1d4ed8" fontSize={10.5}>F₁ = 100 N</HaloText>
            <HaloText x={p2[0] - 10} y={p2[1]} textAnchor="end" fill="#b45309" fontSize={10.5}>F₂ = 100 N</HaloText>
            <HaloText x={p3[0] + 10} y={p3[1] + 4} fill="#dc2626" fontSize={10.5}>F₃ = 100 N</HaloText>
            <HaloText x={res[0] + 10} y={res[1] + 4} fill="#047857" fontSize={9.5}>F₁ + F₂</HaloText>
            <HaloText x={ax} y={ay - 22} textAnchor="middle" fill="#475569" fontSize={9.5}>120°</HaloText>

            <circle cx={ax} cy={ay} r="4.2" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 12} y={ay + 14} textAnchor="end" fontSize={11.5}>A</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 4.15 SGK: F1 ⊥ F2, góc (F2, F3) = 120°, F1 = 20N => F2 = 20/√3 N, F3 = 40/√3 N */
    case 'three_forces_perp_120': {
      const ax = 185, ay = 120;
      const f1 = 76; // 20N upward
      const f2 = f1 / Math.sqrt(3); // ~44px rightward
      const f3x = ax - f2;
      const f3y = ay + f1; // opposite of F1+F2
      return (
        <DiagramFrame
          compact={compact}
          note="Cân bằng tại $A$: $\\overrightarrow{F_1} \\perp \\overrightarrow{F_2}$ và $(\\overrightarrow{F_2}, \\overrightarrow{F_3}) = 120^\\circ \\Rightarrow F_2 = \\frac{20}{\\sqrt{3}}\\text{ N},\\ F_3 = \\frac{40}{\\sqrt{3}}\\text{ N}$."
        >
          <svg viewBox="0 0 370 225" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <rect x={ax} y={ay - f1} width={f2} height={f1} fill="rgba(37, 99, 235, 0.06)" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
            <path d={rightAnglePath(ax, ay, 1, 0, 0, -1, 11)} fill="none" stroke="#64748b" strokeWidth="1.3" />
            <line x1={ax} y1={ay} x2={ax + f2} y2={ay - f1} stroke="#059669" strokeWidth="1.8" strokeDasharray="4 3" markerEnd={`url(#arr-emerald-${uid})`} />

            <line x1={ax} y1={ay} x2={ax} y2={ay - f1} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ax} y1={ay} x2={ax + f2} y2={ay} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ax} y1={ay} x2={f3x} y2={f3y} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />

            <HaloText x={ax - 10} y={ay - f1 / 2} textAnchor="end" fill="#1d4ed8" fontSize={10.5}>F₁ = 20 N</HaloText>
            <HaloText x={ax + f2 + 8} y={ay + 4} fill="#b45309" fontSize={10.5}>F₂</HaloText>
            <HaloText x={f3x - 8} y={f3y + 4} textAnchor="end" fill="#dc2626" fontSize={10.5}>F₃</HaloText>
            <path
              d={arcPath(ax, ay, 22, 0, Math.atan2(f3y - ay, f3x - ax), 1)}
              fill="rgba(217, 119, 6, 0.14)"
              stroke="#d97706"
              strokeWidth="1.5"
            />
            <HaloText x={ax + 20} y={ay + 28} fill="#b45309" fontSize={9.5}>120°</HaloText>

            <circle cx={ax} cy={ay} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={ax - 12} y={ay + 4} textAnchor="end" fontSize={11.5}>A</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.12 / short-c4-8: Kéo kiện hàng 50m bằng lực F = 20N góc 60° */
    case 'pull_crate_50m_60deg': {
      const x0 = 76, y0 = 152;
      const rad = (60 * Math.PI) / 180;
      const fx = x0 + 96 * Math.cos(rad);
      const fy = y0 - 96 * Math.sin(rad);
      return (
        <DiagramFrame
          compact={compact}
          note="Công của lực: $A = \\vec{F}\\cdot\\vec{d} = |\\vec{F}|\\cdot|\\vec{d}|\\cdot\\cos 60^\\circ = 20 \\times 50 \\times 0{,}5 = 500\\text{ J}$."
        >
          <svg viewBox="0 0 370 198" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <rect x="20" y="164" width="330" height="10" fill={`url(#hatch-slate-${uid})`} />
            <line x1="20" y1="164" x2="350" y2="164" stroke="#334155" strokeWidth="2" />

            {/* Crate */}
            <rect x="38" y="124" width="54" height="40" rx="4" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
            <HaloText x={65} y={148} textAnchor="middle" fill="#92400e" fontSize={10}>Kiện hàng</HaloText>

            {/* Displacement vector d = 50m */}
            <line x1={x0} y1={y0} x2={318} y2={y0} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <HaloText x={225} y={y0 - 8} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>Quãng đường d = 50 m</HaloText>

            {/* Force vector F = 20N at 60° */}
            <line x1={x0} y1={y0} x2={fx} y2={fy} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />
            <path d={arcPath(x0, y0, 32, -rad, 0, 1)} fill="rgba(220, 38, 38, 0.14)" stroke="#dc2626" strokeWidth="1.5" />
            <HaloText x={x0 + 36} y={y0 - 15} fill="#b91c1c" fontSize={10}>60°</HaloText>
            <HaloText x={fx + 8} y={fy + 4} fill="#dc2626" fontSize={11}>F = 20 N</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.13: Máy bay 650 km/h hướng Đông + gió 35 km/h hướng Đông Bắc (45°) */
    case 'airplane_wind_45deg': {
      const ox = 46, oy = 148;
      const p1x = 248, p1y = oy; // plane velocity (scaled clearly)
      const wLen = 68; // wind magnified slightly for visibility while clearly smaller
      const rad = (45 * Math.PI) / 180;
      const wx = ox + wLen * Math.cos(rad);
      const wy = oy - wLen * Math.sin(rad);
      const rx = p1x + wLen * Math.cos(rad);
      const ry = p1y - wLen * Math.sin(rad);
      return (
        <DiagramFrame
          compact={compact}
          note="Hợp vận tốc: $|\\vec{v}| = \\sqrt{650^2 + 35^2 + 2\\cdot 650\\cdot 35\\cos 45^\\circ} \\approx 675{,}2\\text{ km/h}$."
        >
          <svg viewBox="0 0 370 190" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1={p1x} y1={p1y} x2={rx} y2={ry} stroke="#059669" strokeWidth="2" strokeDasharray="4 3" markerEnd={`url(#arr-emerald-${uid})`} />
            <line x1={wx} y1={wy} x2={rx} y2={ry} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />

            <line x1={ox} y1={oy} x2={p1x - 3} y2={p1y} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ox} y1={oy} x2={wx} y2={wy} stroke="#059669" strokeWidth="2.4" markerEnd={`url(#arr-emerald-${uid})`} />
            <line x1={ox} y1={oy} x2={rx - 3} y2={ry + 1} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />

            <path d={arcPath(ox, oy, 32, -rad, 0, 1)} fill="rgba(5, 150, 105, 0.14)" stroke="#059669" strokeWidth="1.5" />
            <HaloText x={ox + 38} y={oy - 12} fill="#047857" fontSize={9.5}>45°</HaloText>

            <HaloText x={(ox + p1x) / 2} y={oy + 18} textAnchor="middle" fill="#1d4ed8" fontSize={10}>v_mb = 650 km/h (Đông)</HaloText>
            <HaloText x={wx - 4} y={wy - 8} fill="#047857" fontSize={9.5}>v_gió = 35 km/h (ĐB)</HaloText>
            <HaloText x={rx} y={ry - 10} textAnchor="end" fill="#dc2626" fontSize={10}>v_thực ≈ 675,2 km/h</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 4.20 SGK: Bàn cờ vua 8x8 (0..7), quân mã tại (1;2) -> 6 nước đi hình chữ L */
    case 'chessboard_knight_1_2': {
      const cell = 24;
      const x0 = 92;
      const y0 = 18;
      const knight: [number, number] = [1, 2];
      const targets: [number, number][] = [
        [0, 0],
        [2, 0],
        [3, 1],
        [3, 3],
        [2, 4],
        [0, 4],
      ];
      const cx = (c: number) => x0 + c * cell + cell / 2;
      const cy = (r: number) => y0 + (7 - r) * cell + cell / 2;
      return (
        <DiagramFrame
          compact={compact}
          note="Quân mã tại $(1; 2)$ đi theo các vectơ $(\\pm 2; \\pm 1), (\\pm 1; \\pm 2)$ cho $6$ vị trí hợp lệ: $(0;0), (2;0), (3;1), (3;3), (2;4), (0;4)$."
        >
          <svg viewBox="0 0 370 232" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {Array.from({ length: 8 }).map((_, r) =>
              Array.from({ length: 8 }).map((__, c) => {
                const dark = (r + c) % 2 === 1;
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={x0 + c * cell}
                    y={y0 + (7 - r) * cell}
                    width={cell}
                    height={cell}
                    fill={dark ? '#e2e8f0' : '#ffffff'}
                    stroke="#cbd5e1"
                    strokeWidth="0.6"
                  />
                );
              })
            )}
            {/* Coordinate numbers 0..7 */}
            {Array.from({ length: 8 }).map((_, i) => (
              <g key={i}>
                <HaloText x={cx(i)} y={y0 + 8 * cell + 14} textAnchor="middle" fill="#475569" fontSize={9}>{i}</HaloText>
                <HaloText x={x0 - 8} y={cy(i) + 3} textAnchor="end" fill="#475569" fontSize={9}>{i}</HaloText>
              </g>
            ))}
            {/* L-move arrows */}
            {targets.map(([tx, ty], i) => (
              <g key={i}>
                <line
                  x1={cx(knight[0])}
                  y1={cy(knight[1])}
                  x2={cx(tx)}
                  y2={cy(ty)}
                  stroke="#059669"
                  strokeWidth="1.7"
                  strokeDasharray="3 2"
                  markerEnd={`url(#arr-emerald-${uid})`}
                />
                <circle cx={cx(tx)} cy={cy(ty)} r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.3" />
              </g>
            ))}
            {/* Knight */}
            <circle cx={cx(knight[0])} cy={cy(knight[1])} r="8" fill="#2563eb" stroke="#ffffff" strokeWidth="1.6" />
            <text x={cx(knight[0])} y={cy(knight[1]) + 3.5} textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="800">M</text>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.11 / essay-c4-5: Hồ nước 200x180m, 4 cột điện thẳng hàng C1(20;0) -> C4(170;180) */
    case 'lake_power_poles': {
      const mapX = (x: number) => 56 + (x / 200) * 260;
      const mapY = (y: number) => 194 - (y / 180) * 156;
      const poles = [
        { l: 'C₁(20; 0)', x: 20, y: 0 },
        { l: 'C₂(70; 60)', x: 70, y: 60 },
        { l: 'C₃(120; 120)', x: 120, y: 120 },
        { l: 'C₄(170; 180)', x: 170, y: 180 },
      ];
      return (
        <DiagramFrame
          compact={compact}
          note="Chia đều đoạn $C_1C_4$ thành $3$ phần bằng nhau với bước dịch $\\frac{1}{3}\\overrightarrow{C_1C_4} = (50; 60) \\Rightarrow C_2(70;60),\\ C_3(120;120)$."
        >
          <svg viewBox="0 0 370 226" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {/* Lake rectangle 200 x 180 */}
            <rect x={mapX(0)} y={mapY(180)} width={260} height={156} fill="rgba(14, 165, 233, 0.1)" stroke="#0284c7" strokeWidth="1.8" />
            <HaloText x={mapX(100)} y={mapY(180) - 8} textAnchor="middle" fill="#0369a1" fontSize={9.5}>Hồ nước 200 m × 180 m</HaloText>
            {/* Axes */}
            <line x1={42} y1={mapY(0)} x2={342} y2={mapY(0)} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={mapX(0)} y1={208} x2={mapX(0)} y2={22} stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={mapX(200)} y={mapY(0) + 15} textAnchor="middle" fill="#475569" fontSize={9}>200</HaloText>
            <HaloText x={mapX(0) - 8} y={mapY(180) + 4} textAnchor="end" fill="#475569" fontSize={9}>180</HaloText>
            {/* Straight power line */}
            <line x1={mapX(20)} y1={mapY(0)} x2={mapX(170)} y2={mapY(180)} stroke="#dc2626" strokeWidth="2.4" strokeDasharray="5 3" />
            {poles.map((p, i) => (
              <g key={i}>
                <circle cx={mapX(p.x)} cy={mapY(p.y)} r="4.5" fill={i === 0 || i === 3 ? '#2563eb' : '#dc2626'} stroke="#ffffff" strokeWidth="1.5" />
                <HaloText x={mapX(p.x) + 8} y={mapY(p.y) + (i === 0 ? -7 : 4)} fill={i === 0 || i === 3 ? '#1d4ed8' : '#b91c1c'} fontSize={9.5}>
                  {p.l}
                </HaloText>
              </g>
            ))}
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài tập thực tế 4.31: Ô tô 2,5 tấn lên dốc 50m nghiêng 15° -> công trọng lực P·s·cos(105°) */
    case 'car_ramp_15deg': {
      const x0 = 42, y0 = 176;
      const rad = (15 * Math.PI) / 180;
      const x1 = 330, y1 = y0 - (x1 - x0) * Math.tan(rad);
      const cx = 185, cy = y0 - (cx - x0) * Math.tan(rad);
      return (
        <DiagramFrame
          compact={compact}
          note="Trọng lực $\\vec{P}$ ($P = 25\\,000\\text{ N}$) hợp với hướng chuyển động lên dốc $\\vec{s}$ ($50\\text{ m}$) góc $90^\\circ + 15^\\circ = 105^\\circ \\Rightarrow A_P = P\\cdot s\\cdot\\cos 105^\\circ \\approx -323\\,524\\text{ J}$."
        >
          <svg viewBox="0 0 370 212" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            {/* Ramp triangle */}
            <polygon points={`${x0},${y0} ${x1},${y0} ${x1},${y1}`} fill="rgba(148, 163, 184, 0.14)" stroke="#475569" strokeWidth="1.8" />
            <path d={arcPath(x0, y0, 48, -rad, 0, 1)} fill="rgba(37, 99, 235, 0.14)" stroke="#2563eb" strokeWidth="1.5" />
            <HaloText x={x0 + 56} y={y0 - 6} fill="#1d4ed8" fontSize={10}>15°</HaloText>

            {/* Displacement s along ramp */}
            <line x1={cx} y1={cy} x2={cx + 92 * Math.cos(rad)} y2={cy - 92 * Math.sin(rad)} stroke="#2563eb" strokeWidth="2.8" markerEnd={`url(#arr-blue-${uid})`} />
            <HaloText x={cx + 55} y={cy - 28} fill="#1d4ed8" fontSize={10}>s = 50 m</HaloText>

            {/* Gravity vector P vertically down */}
            <line x1={cx} y1={cy} x2={cx} y2={cy + 62} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />
            <HaloText x={cx - 8} y={cy + 58} textAnchor="end" fill="#dc2626" fontSize={10.5}>P = 25 000 N</HaloText>

            {/* Angle 105° between s and P */}
            <path d={arcPath(cx, cy, 24, -rad, Math.PI / 2, 1)} fill="rgba(217, 119, 6, 0.18)" stroke="#d97706" strokeWidth="1.5" />
            <HaloText x={cx + 28} y={cy + 16} fill="#b45309" fontSize={9.5}>105°</HaloText>

            <circle cx={cx} cy={cy} r="5" fill="#0f172a" stroke="#ffffff" strokeWidth="1.5" />
            <HaloText x={cx - 10} y={cy - 10} textAnchor="end" fontSize={10}>Ô tô (2,5 tấn)</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* mcq-c4-23: Ca nô 40 km/h vuông góc dòng nước 10 km/h */
    case 'canoe_perp_river': {
      const ox = 110, oy = 166;
      return (
        <DiagramFrame
          compact={compact}
          note="Hai vận tốc vuông góc: $|\\vec{v}_{\\text{thực}}| = \\sqrt{40^2 + 10^2} = 10\\sqrt{17} \\approx 41{,}2\\text{ km/h}$."
        >
          <svg viewBox="0 0 360 198" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <rect x="24" y="34" width="312" height="132" fill="rgba(14, 165, 233, 0.08)" />
            <line x1="24" y1="34" x2="336" y2="34" stroke="#0284c7" strokeWidth="2" />
            <line x1="24" y1="166" x2="336" y2="166" stroke="#0284c7" strokeWidth="2" />
            <path d={rightAnglePath(ox, oy, 1, 0, 0, -1, 11)} fill="none" stroke="#64748b" strokeWidth="1.3" />
            <line x1={ox} y1={oy} x2={ox} y2={46} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ox} y1={oy} x2={ox + 48} y2={oy} stroke="#059669" strokeWidth="2.6" markerEnd={`url(#arr-emerald-${uid})`} />
            <line x1={ox} y1={oy} x2={ox + 48} y2={46} stroke="#dc2626" strokeWidth="2.6" markerEnd={`url(#arr-rose-${uid})`} />
            <line x1={ox} y1={46} x2={ox + 48} y2={46} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="3 3" />
            <line x1={ox + 48} y1={oy} x2={ox + 48} y2={46} stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="3 3" />
            <HaloText x={ox - 10} y={106} textAnchor="end" fill="#1d4ed8" fontSize={10}>v_canô = 40</HaloText>
            <HaloText x={ox + 26} y={oy + 16} textAnchor="middle" fill="#047857" fontSize={10}>v_nước = 10</HaloText>
            <HaloText x={ox + 60} y={96} fill="#dc2626" fontSize={10}>v_thực = 10√17</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* short-c4-2: Hai lực vuông góc 60N và 80N -> 100N */
    case 'two_forces_perp_60_80': {
      const ox = 86, oy = 166;
      const f1 = 160; // 80N
      const f2 = 120; // 60N
      return (
        <DiagramFrame
          compact={compact}
          note="Hai lực vuông góc: $|\\vec{F}| = \\sqrt{60^2 + 80^2} = 100\\text{ N}$."
        >
          <svg viewBox="0 0 360 198" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <rect x={ox} y={oy - f2} width={f1} height={f2} fill="rgba(37, 99, 235, 0.06)" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 3" />
            <path d={rightAnglePath(ox, oy, 1, 0, 0, -1, 12)} fill="none" stroke="#64748b" strokeWidth="1.3" />
            <line x1={ox} y1={oy} x2={ox + f1} y2={oy} stroke="#2563eb" strokeWidth="2.6" markerEnd={`url(#arr-blue-${uid})`} />
            <line x1={ox} y1={oy} x2={ox} y2={oy - f2} stroke="#d97706" strokeWidth="2.6" markerEnd={`url(#arr-amber-${uid})`} />
            <line x1={ox} y1={oy} x2={ox + f1} y2={oy - f2} stroke="#dc2626" strokeWidth="2.8" markerEnd={`url(#arr-rose-${uid})`} />
            <HaloText x={ox + f1 / 2} y={oy + 18} textAnchor="middle" fill="#1d4ed8" fontSize={10.5}>F₂ = 80 N</HaloText>
            <HaloText x={ox - 10} y={oy - f2 / 2} textAnchor="end" fill="#b45309" fontSize={10.5}>F₁ = 60 N</HaloText>
            <HaloText x={ox + f1 / 2 + 12} y={oy - f2 / 2 - 8} fill="#dc2626" fontSize={10.5}>F = 100 N</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 6.8 SGK: h(t) = -5t^2 + 10t + 2 */
    case 'ball_trajectory_6_8': {
      const mapX = (t: number) => 48 + t * 118;
      const mapY = (h: number) => 186 - h * 20;
      const pts: string[] = [];
      for (let t = 0; t <= 2.184; t += 0.04) {
        pts.push(`${mapX(t).toFixed(1)},${mapY(-5 * t * t + 10 * t + 2).toFixed(1)}`);
      }
      return (
        <DiagramFrame
          compact={compact}
          note="Đồ thị $h(t) = -5t^2 + 10t + 2$: xuất phát $(0; 2)$, đạt đỉnh cực đại $I(1; 7)$ ($7\\text{ m}$), chạm đất tại $t \\approx 2{,}18\\text{ s}$."
        >
          <svg viewBox="0 0 360 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1="28" y1={mapY(0)} x2="342" y2={mapY(0)} stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={mapX(0)} y1="202" x2={mapX(0)} y2="18" stroke="#334155" strokeWidth="1.6" markerEnd={`url(#arr-axis-${uid})`} />
            <HaloText x={342} y={mapY(0) - 7} textAnchor="end" fontStyle="italic">t (s)</HaloText>
            <HaloText x={mapX(0) + 8} y={24} fontStyle="italic">h (m)</HaloText>
            <line x1={mapX(1)} y1={mapY(7)} x2={mapX(1)} y2={mapY(0)} stroke="#d97706" strokeWidth="1.3" strokeDasharray="4 3" />
            <line x1={mapX(0)} y1={mapY(7)} x2={mapX(1)} y2={mapY(7)} stroke="#d97706" strokeWidth="1.3" strokeDasharray="4 3" />
            <polyline fill="none" stroke="#2563eb" strokeWidth="2.8" points={pts.join(' ')} />
            <circle cx={mapX(0)} cy={mapY(2)} r="4" fill="#4f46e5" />
            <HaloText x={mapX(0) - 8} y={mapY(2) + 4} textAnchor="end" fill="#4f46e5" fontSize={9.5}>2</HaloText>
            <circle cx={mapX(1)} cy={mapY(7)} r="4.5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.4" />
            <HaloText x={mapX(1) + 8} y={mapY(7) - 6} fill="#b91c1c" fontSize={10}>Đỉnh I(1; 7)</HaloText>
            <circle cx={mapX(2.18)} cy={mapY(0)} r="4.2" fill="#059669" />
            <HaloText x={mapX(2.18)} y={mapY(0) + 16} textAnchor="middle" fill="#047857" fontSize={9.5}>t ≈ 2,18 s</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài 6.25 SGK: Cổng parabol y = -0.5 x^2 + 4 */
    case 'parabolic_gate_6_25': {
      const cx = 185, cy = 180, scale = 32;
      const mapX = (x: number) => cx + x * scale;
      const mapY = (y: number) => cy - y * scale;
      const root = Math.sqrt(8);
      const pts: string[] = [];
      for (let x = -root; x <= root; x += 0.08) {
        pts.push(`${mapX(x).toFixed(1)},${mapY(-0.5 * x * x + 4).toFixed(1)}`);
      }
      return (
        <DiagramFrame
          compact={compact}
          note="Cổng parabol $y = -\\frac{1}{2}x^2 + 4$: chiều cao tối đa $h = 4\\text{ m}$ tại đỉnh $I(0; 4)$; khoảng cách hai chân cổng là $2\\sqrt{8} = 4\\sqrt{2} \\approx 5{,}66\\text{ m}$."
        >
          <svg viewBox="0 0 370 212" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1="28" y1={cy} x2="345" y2={cy} stroke="#334155" strokeWidth="1.8" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="196" x2={cx} y2="18" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <polygon points={`${mapX(-root)},${cy} ${pts.join(' ')} ${mapX(root)},${cy}`} fill="rgba(37, 99, 235, 0.08)" />
            <polyline fill="none" stroke="#2563eb" strokeWidth="3" points={pts.join(' ')} />
            <circle cx={cx} cy={mapY(4)} r="4.5" fill="#dc2626" />
            <HaloText x={cx + 10} y={mapY(4) - 4} fill="#b91c1c" fontSize={10}>I(0; 4) — Cao 4 m</HaloText>
            <circle cx={mapX(-root)} cy={cy} r="4" fill="#059669" />
            <circle cx={mapX(root)} cy={cy} r="4" fill="#059669" />
            <HaloText x={mapX(-root)} y={cy + 16} textAnchor="middle" fill="#047857" fontSize={9.5}>-2√2</HaloText>
            <HaloText x={mapX(root)} y={cy + 16} textAnchor="middle" fill="#047857" fontSize={9.5}>2√2</HaloText>
            <HaloText x={cx} y={cy + 16} textAnchor="middle" fill="#1d4ed8" fontSize={9.5}>Rộng 4√2 ≈ 5,66 m</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài CĐ 3.1: Đường hầm xuyên núi mặt cắt NỬA ELIP rộng 12m (a=6), cao 4m (b=4), c=2√5 */
    case 'semi_ellipse_tunnel': {
      const cx = 185, cy = 166, scale = 22;
      const a = 6, b = 4, c = Math.sqrt(20);
      return (
        <DiagramFrame
          compact={compact}
          note="Thiết diện hầm nửa elip $\\frac{x^2}{36} + \\frac{y^2}{16} = 1$ ($y \\ge 0$): $a = 6\\text{ m},\\ b = 4\\text{ m}$, khoảng cách tâm đến tiêu điểm $c = \\sqrt{36-16} = 2\\sqrt{5} \\approx 4{,}47\\text{ m}$."
        >
          <svg viewBox="0 0 370 205" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <rect x="20" y={cy} width="330" height="10" fill={`url(#hatch-slate-${uid})`} />
            <line x1="20" y1={cy} x2="352" y2={cy} stroke="#334155" strokeWidth="1.8" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={cx} y1="188" x2={cx} y2="24" stroke="#334155" strokeWidth="1.5" markerEnd={`url(#arr-axis-${uid})`} />
            <path
              d={`M ${cx - a * scale} ${cy} A ${a * scale} ${b * scale} 0 0 1 ${cx + a * scale} ${cy}`}
              fill="rgba(37, 99, 235, 0.1)"
              stroke="#2563eb"
              strokeWidth="2.8"
            />
            <circle cx={cx - c * scale} cy={cy} r="4.2" fill="#dc2626" />
            <circle cx={cx + c * scale} cy={cy} r="4.2" fill="#dc2626" />
            <HaloText x={cx - c * scale} y={cy - 10} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₁(-2√5; 0)</HaloText>
            <HaloText x={cx + c * scale} y={cy - 10} textAnchor="middle" fill="#b91c1c" fontSize={9.5}>F₂(2√5; 0)</HaloText>
            <HaloText x={cx + 10} y={cy - b * scale - 4} fill="#1d4ed8" fontSize={10}>Cao b = 4 m</HaloText>
            <HaloText x={cx - a * scale} y={cy + 20} textAnchor="middle" fill="#475569" fontSize={9.5}>-6</HaloText>
            <HaloText x={cx + a * scale} y={cy + 20} textAnchor="middle" fill="#475569" fontSize={9.5}>6</HaloText>
            <HaloText x={cx} y={cy + 22} textAnchor="middle" fill="#1d4ed8" fontSize={10}>Chiều rộng 2a = 12 m</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài CĐ 3.2: Ăng-ten parabol đường kính 1.2m, độ sâu 0.2m => tiêu điểm OF = 0.45m */
    case 'satellite_dish_1_2m': {
      // Exact parabola y^2 = 1.8 x (2p = 1.8 => p/2 = 0.45). At x=0.2, y=±0.6!
      const ox = 76, cy = 112, sx = 240, sy = 125;
      const pts: string[] = [];
      for (let y = -0.6; y <= 0.601; y += 0.03) {
        const x = (y * y) / 1.8;
        pts.push(`${(ox + x * sx).toFixed(1)},${(cy - y * sy).toFixed(1)}`);
      }
      const fx = ox + 0.45 * sx;
      const mouthX = ox + 0.2 * sx;
      return (
        <DiagramFrame
          compact={compact}
          note="Parabol $y^2 = 1{,}8x$: đường kính miệng $1{,}2\\text{ m}$ ($y = \\pm 0{,}6$), độ sâu $0{,}2\\text{ m}$ $\\Rightarrow$ tiêu điểm $F$ cách đỉnh $OF = \\frac{p}{2} = 0{,}45\\text{ m}$."
        >
          <svg viewBox="0 0 370 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1="36" y1={cy} x2="348" y2={cy} stroke="#334155" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="200" x2={ox} y2="24" stroke="#334155" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
            <polyline fill="none" stroke="#2563eb" strokeWidth="3.2" points={pts.join(' ')} />
            <line x1={mouthX} y1={cy - 0.6 * sy} x2={mouthX} y2={cy + 0.6 * sy} stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
            {/* Parallel signal rays reflecting to F */}
            {[-0.48, 0.48].map((yv, idx) => {
              const rx = ox + ((yv * yv) / 1.8) * sx;
              const ry = cy - yv * sy;
              return (
                <g key={idx}>
                  <line x1="322" y1={ry} x2={rx + 4} y2={ry} stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" markerEnd={`url(#arr-amber-${uid})`} />
                  <line x1={rx} y1={ry} x2={fx - 4} y2={cy} stroke="#059669" strokeWidth="1.6" markerEnd={`url(#arr-emerald-${uid})`} />
                </g>
              );
            })}
            <circle cx={fx} cy={cy} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
            <HaloText x={fx + 8} y={cy - 10} fill="#b91c1c" fontSize={10}>F(0,45; 0)</HaloText>
            <HaloText x={mouthX + 10} y={cy + 0.6 * sy + 4} fill="#1d4ed8" fontSize={9.5}>Miệng 1,2 m • Sâu 0,2 m</HaloText>
          </svg>
        </DiagramFrame>
      );
    }

    /* Bài CĐ ÔN.4: Gương cầu parabol đường kính 60cm (y=±30), tiêu cự OF = 50cm => y^2 = 200x => độ sâu x = 4.5cm */
    case 'telescope_mirror_60cm': {
      // Visually clear scale: x up to 55cm, y in [-30, 30]
      const ox = 72, cy = 112, sx = 3.8, sy = 2.6;
      const pts: string[] = [];
      for (let y = -30; y <= 30; y += 2) {
        const x = (y * y) / 200; // max 4.5 cm
        pts.push(`${(ox + x * sx * 3).toFixed(1)},${(cy - y * sy).toFixed(1)}`);
      }
      const fx = ox + 50 * sx;
      return (
        <DiagramFrame
          compact={compact}
          note="Gương parabol $y^2 = 200x$ có tiêu cự $OF = 50\\text{ cm}$ và miệng rộng $60\\text{ cm}$ ($y = \\pm 30$) $\\Rightarrow$ độ sâu tại tâm $x = \\frac{30^2}{200} = 4{,}5\\text{ cm}$."
        >
          <svg viewBox="0 0 370 218" className="w-full block select-none bg-white rounded-xl border border-slate-200/80">
            <SvgSharedDefs uid={uid} />
            <line x1="34" y1={cy} x2="348" y2={cy} stroke="#334155" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
            <line x1={ox} y1="202" x2={ox} y2="20" stroke="#334155" strokeWidth="1.4" markerEnd={`url(#arr-axis-${uid})`} />
            <polyline fill="none" stroke="#4f46e5" strokeWidth="3.5" points={pts.join(' ')} />
            {[-24, 24].map((yv, idx) => {
              const rx = ox + ((yv * yv) / 200) * sx * 3;
              const ry = cy - yv * sy;
              return (
                <g key={idx}>
                  <line x1="330" y1={ry} x2={rx + 4} y2={ry} stroke="#d97706" strokeWidth="1.4" strokeDasharray="4 3" markerEnd={`url(#arr-amber-${uid})`} />
                  <line x1={rx} y1={ry} x2={fx - 4} y2={cy} stroke="#059669" strokeWidth="1.5" markerEnd={`url(#arr-emerald-${uid})`} />
                </g>
              );
            })}
            <circle cx={fx} cy={cy} r="5" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
            <HaloText x={fx} y={cy - 12} textAnchor="middle" fill="#b91c1c" fontSize={10}>F(50; 0) — Tiêu cự 50 cm</HaloText>
            <HaloText x={ox + 26} y={cy + 86} fill="#4f46e5" fontSize={9.5}>Đường kính 60 cm • Độ sâu 4,5 cm</HaloText>
          </svg>
        </DiagramFrame>
      );
    }
  }
};
