import React from 'react';
import { renderToan9Chuong1Diagram } from './chuong1Diagrams';
import {
  ExactCombinatoricsProbSVG,
  ExactCoordinatePlaneSVG,
  ExactNumberLineSVG,
  ExactPolygonVectorSVG,
  ExactStatisticsChartSVG,
  ExactTriangleSVG,
} from './geometryPrimitives';

/**
 * Resolves a mathematically exact, unique diagram for Toán 9 SGK exercises
 * based on exercise number and prompt content.
 * Returns null if the exercise has no specialized geometric/visual override.
 */
export function renderSgkExerciseDiagram(
  exerciseNumber: string,
  _questionText: string,
  compact = false
): React.ReactNode | null {
  const num = exerciseNumber.trim();

  /* ===================== CHƯƠNG I: PHƯƠNG TRÌNH & HỆ PT BẬC NHẤT 2 ẨN ===================== */
  const chuong1Diagram = renderToan9Chuong1Diagram(num, compact);
  if (chuong1Diagram) return chuong1Diagram;

  /* ===================== CHƯƠNG II: BẤT PHƯƠNG TRÌNH BẬC NHẤT 1 ẨN ===================== */
  if (num === 'Bài 2.13 SGK') {
    return (
      <ExactNumberLineSVG
        compact={compact}
        tracks={[
          { label: 'a) x > 2', color: '#2563eb', segments: [{ left: 2, right: null, leftClosed: false, rightClosed: false }] },
          { label: 'b) x ≤ 3', color: '#d97706', segments: [{ left: null, right: 3, leftClosed: false, rightClosed: true }] },
          { label: 'c) x < 8', color: '#059669', highlightFill: true, segments: [{ left: null, right: 8, leftClosed: false, rightClosed: false }] },
        ]}
        note="Biểu diễn nghiệm trên trục số: dấu $>$ hoặc $<$ dùng ngoặc tròn / tròn rỗng; $\\le$ hoặc $\\ge$ dùng ngoặc vuông / tròn đặc."
      />
    );
  }

  /* ===================== CHƯƠNG IV: HỆ THỨC LƯỢNG TRONG TAM GIÁC VUÔNG ===================== */
  if (num === 'Bài 4.1 SGK') {
    return (
      <ExactTriangleSVG
        compact={compact}
        a={10}
        b={8}
        c={6}
        rightAt="A"
        sideLabels={{ a: 'BC = 10 cm', b: 'AC = 8 cm', c: 'AB = 6 cm' }}
        angleLabels={{ C: 'C' }}
        note="$\\triangle ABC$ vuông tại $A$ ($AB = 6,\\ BC = 10 \\Rightarrow AC = 8$): $\\sin C = 0{,}6$, $\\cos C = 0{,}8$, $\\tan C = 0{,}75$."
      />
    );
  }
  if (num === 'Bài 4.8 SGK') {
    const h = 12 * Math.tan((40 * Math.PI) / 180);
    const hyp = Math.hypot(12, h);
    return (
      <ExactTriangleSVG
        compact={compact}
        a={hyp}
        b={12}
        c={h}
        rightAt="A"
        labels={{ A: 'A (Gốc cây)', B: 'B (Ngọn)', C: 'C (Đỉnh bóng)' }}
        sideLabels={{ b: 'AC = 12 m', c: 'h ≈ 10,1 m' }}
        angleLabels={{ C: '40°' }}
        note="Góc tia nắng $\\widehat{ACB} = 40^\\circ$, bóng $AC = 12\\text{ m} \\Rightarrow h = AB = 12\\tan 40^\\circ \\approx 10{,}1\\text{ m}$."
      />
    );
  }

  /* ===================== CHƯƠNG V: ĐƯỜNG TRÒN ===================== */
  if (num === 'Bài 5.1 SGK') {
    return (
      <ExactPolygonVectorSVG
        kind="rectangle"
        params={{ w: 6, h: 8, wLabel: 'AB = 6 cm', hLabel: 'BC = 8 cm' }}
        compact={compact}
        note="Hình chữ nhật $ABCD$ có bốn đỉnh cách đều giao điểm $O$ hai đường chéo một khoảng $R = \\frac{AC}{2} = \\frac{\\sqrt{6^2+8^2}}{2} = 5\\text{ cm}$."
      />
    );
  }
  if (num === 'Bài 5.5 SGK') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        circles={[{ cx: 0, cy: 0, r: 5, color: '#2563eb' }]}
        segments={[
          { from: [-4, 3], to: [4, 3], color: '#059669' },
          { from: [0, 0], to: [0, 3], color: '#dc2626', dashed: true },
          { from: [0, 0], to: [4, 3], color: '#d97706', dashed: true },
        ]}
        points={[
          { label: 'O', x: 0, y: 0, color: '#1e293b' },
          { label: 'A', x: -4, y: 3, color: '#059669' },
          { label: 'B', x: 4, y: 3, color: '#059669' },
          { label: 'H', x: 0, y: 3, color: '#dc2626' },
        ]}
        fixedBounds={{ xMin: -6, xMax: 6, yMin: -6, yMax: 6 }}
        note="$R = OA = 5\\text{ cm}$, $HA = \\frac{AB}{2} = 4\\text{ cm} \\Rightarrow OH = \\sqrt{5^2 - 4^2} = 3\\text{ cm}$."
      />
    );
  }
  if (num === 'Bài 5.10 SGK') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        circles={[
          { cx: 0, cy: 0, r: 5, color: '#2563eb' },
          { cx: 0, cy: 0, r: 3, color: '#dc2626' },
        ]}
        points={[{ label: 'O', x: 0, y: 0, color: '#1e293b' }]}
        segments={[
          { from: [0, 0], to: [3, 0], color: '#dc2626', dashed: true },
          { from: [0, 0], to: [4, 3], color: '#2563eb', dashed: true },
        ]}
        fixedBounds={{ xMin: -6, xMax: 6, yMin: -6, yMax: 6 }}
        note="Hình vành khuyên giới hạn bởi hai đường tròn $(O; 5\\text{ cm})$ và $(O; 3\\text{ cm})$: $S_{vk} = \\pi(5^2 - 3^2) = 16\\pi \\approx 50{,}27\\text{ cm}^2$."
      />
    );
  }
  if (num === 'Bài 5.16 SGK') {
    // O(0,0), R=6, M(10,0) -> OA=6, MA=8 -> A=(3.6, 4.8), B=(3.6, -4.8)
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        circles={[{ cx: 0, cy: 0, r: 6, color: '#2563eb' }]}
        segments={[
          { from: [10, 0], to: [3.6, 4.8], color: '#dc2626' },
          { from: [10, 0], to: [3.6, -4.8], color: '#dc2626' },
          { from: [0, 0], to: [3.6, 4.8], color: '#059669', dashed: true },
          { from: [0, 0], to: [10, 0], color: '#64748b', dashed: true },
          { from: [3.6, 4.8], to: [3.6, -4.8], color: '#d97706' },
        ]}
        points={[
          { label: 'O', x: 0, y: 0, color: '#1e293b' },
          { label: 'M', x: 10, y: 0, color: '#dc2626' },
          { label: 'A', x: 3.6, y: 4.8, color: '#059669' },
          { label: 'B', x: 3.6, y: -4.8, color: '#059669' },
        ]}
        fixedBounds={{ xMin: -7, xMax: 11.5, yMin: -7, yMax: 7 }}
        note="$MA = MB = \\sqrt{10^2 - 6^2} = 8\\text{ cm}$, $AB = 2AH = 2\\cdot\\frac{6\\cdot 8}{10} = 9{,}6\\text{ cm}$."
      />
    );
  }
  if (num === 'Bài 5.22 SGK') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        circles={[
          { cx: 0, cy: 0, r: 5, color: '#2563eb' },
          { cx: 6, cy: 0, r: 3, color: '#dc2626' },
        ]}
        points={[
          { label: 'O', x: 0, y: 0, color: '#2563eb' },
          { label: "O'", x: 6, y: 0, color: '#dc2626' },
        ]}
        segments={[{ from: [0, 0], to: [6, 0], color: '#059669', dashed: true }]}
        fixedBounds={{ xMin: -6, xMax: 10, yMin: -6, yMax: 6 }}
        note="Minh họa trường hợp b) $OO' = 6\\text{ cm}$ ($R - r = 2 < 6 < 8 = R + r$): hai đường tròn cắt nhau."
      />
    );
  }

  /* ===================== CHƯƠNG VI: HÀM SỐ y = ax² ===================== */
  if (num === 'Bài 6.1 SGK') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        parabolas={[{ a: 0.5, b: 0, c: 0, color: '#2563eb', showVertex: true, showAxis: true }]}
        points={[
          { label: 'O(0;0)', x: 0, y: 0, color: '#dc2626' },
          { label: '(-2;2)', x: -2, y: 2, color: '#059669' },
          { label: '(2;2)', x: 2, y: 2, color: '#059669' },
          { label: '(4;8)', x: 4, y: 8, color: '#2563eb' },
        ]}
        fixedBounds={{ xMin: -5, xMax: 5, yMin: -1, yMax: 9 }}
        note="Đồ thị hàm số $y = \\frac{1}{2}x^2$ là parabol có đỉnh $O(0; 0)$, nhận $Oy$ làm trục đối xứng và quay bề lõm lên trên."
      />
    );
  }
  if (num === 'Bài 6.3 SGK') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        parabolas={[{ a: 0.25, b: 0, c: 0, color: '#2563eb', showVertex: true }]}
        points={[
          { label: 'O(0;0)', x: 0, y: 0, color: '#1e293b' },
          { label: '(2;1)', x: 2, y: 1, color: '#059669' },
          { label: '(3; 2,25)', x: 3, y: 2.25, color: '#dc2626' },
        ]}
        fixedBounds={{ xMin: -4, xMax: 4, yMin: -0.8, yMax: 3.5 }}
        note="Chảo parabol $y = \\frac{1}{4}x^2$ đi qua $(2; 1)$; tại $x = 3\\text{ dm}$ có độ sâu $y = 2{,}25\\text{ dm}$."
      />
    );
  }

  /* ===================== CHƯƠNG VII & VIII: THỐNG KÊ & XÁC SUẤT ===================== */
  if (num === 'Bài 7.1 SGK') {
    return (
      <ExactStatisticsChartSVG
        compact={compact}
        series={[{ label: 'Số anh chị em', values: [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3], color: '#2563eb' }]}
        note="Mẫu số liệu 20 học sinh: giá trị $0$ ($n=3$), $1$ ($n=9$), $2$ ($n=6$), $3$ ($n=2$)."
      />
    );
  }
  if (num === 'Bài 8.1 SGK') {
    return (
      <ExactCombinatoricsProbSVG
        kind="group_select"
        compact={compact}
        groups={[
          { label: 'Bi Xanh, Đỏ, Vàng', total: 3, pick: 'Lần 1: 3 cách', color: '#2563eb' },
          { label: 'Không bỏ lại', total: 2, pick: 'Lần 2: 2 cách → n(Ω) = 6', color: '#059669' },
        ]}
        note="$\\Omega = \\{(X;Đ), (X;V), (Đ;X), (Đ;V), (V;X), (V;Đ)\\} \\Rightarrow n(\\Omega) = 6$."
      />
    );
  }

  /* ===================== CHƯƠNG IX: ĐƯỜNG TRÒN NGOẠI TIẾP - NỘI TIẾP ===================== */
  if (num === 'Bài 9.8 SGK') {
    return (
      <ExactTriangleSVG
        compact={compact}
        a={6}
        b={6}
        c={6}
        sideLabels={{ a: '6 cm', b: '6 cm', c: '6 cm' }}
        showCircumcircle
        showIncircle
        note="Tam giác đều cạnh $6\\text{ cm}$ có bán kính ngoại tiếp $R = 2\\sqrt{3}\\text{ cm}$ và nội tiếp $r = \\sqrt{3}\\text{ cm}$."
      />
    );
  }
  if (num === 'Bài 9.21 SGK') {
    return (
      <ExactPolygonVectorSVG
        kind="hexagon_center"
        compact={compact}
        note="Lục giác đều ($n = 6$) có mỗi góc trong bằng $\\frac{(6-2)\\cdot 180^\\circ}{6} = 120^\\circ$."
      />
    );
  }

  return null;
}
