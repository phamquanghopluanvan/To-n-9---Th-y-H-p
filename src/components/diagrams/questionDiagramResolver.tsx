import React from 'react';
import { Question } from '../../types/math';
import {
  CoordPoint,
  ExactCombinatoricsProbSVG,
  ExactCoordinatePlaneSVG,
  ExactNumberLineSVG,
  ExactTriangleSVG,
} from './geometryPrimitives';

/**
 * Extracts named coordinate points like A(1; 3), B(-2; 5), M(0; -1), O(0; 0) from LaTeX text.
 */
function extractNamedPoints(text: string): CoordPoint[] {
  const regex = /\b([A-Z])\(\s*(-?\d+(?:\.\d+)?)\s*;\s*(-?\d+(?:\.\d+)?)\s*\)/g;
  const seen = new Set<string>();
  const pts: CoordPoint[] = [];
  const colors = ['#2563eb', '#dc2626', '#059669', '#d97706', '#7c3aed'];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    const name = m[1];
    const x = parseFloat(m[2]);
    const y = parseFloat(m[3]);
    const key = `${name}:${x}:${y}`;
    if (!seen.has(key) && Number.isFinite(x) && Number.isFinite(y)) {
      seen.add(key);
      pts.push({
        label: `${name}(${x};${y})`,
        x,
        y,
        color: colors[pts.length % colors.length],
      });
    }
  }
  return pts;
}

/**
 * Renders an exact, question-specific mathematical diagram for any Question in Toán 9 QUESTION_BANK.
 * Returns null if the question is purely verbal/algebraic and should not display an artificial diagram.
 */
export function renderQuestionSpecificDiagram(
  q: Question,
  compact = true
): React.ReactNode | null {
  const prompt = q.prompt || '';

  /* --- 1. Exact ID Matches for Toán 9 Bank Questions with Visual/Geometric Models --- */
  if (q.id === 't9-c2-b6-mcq-2') {
    return (
      <ExactNumberLineSVG
        compact={compact}
        tracks={[
          { label: 'x ≥ -2', color: '#059669', highlightFill: true, segments: [{ left: -2, right: null, leftClosed: true, rightClosed: false }] },
        ]}
        note="Nghiệm bất phương trình $-2x \\le 4 \\Leftrightarrow x \\ge -2$ (nửa khoảng $[-2; +\\infty)$)."
      />
    );
  }
  if (q.id === 't9-c4-b11-mcq-1') {
    return (
      <ExactTriangleSVG
        compact={compact}
        a={5}
        b={4}
        c={3}
        rightAt="A"
        sideLabels={{ a: 'BC = 5', b: 'AC = 4', c: 'AB = 3' }}
        angleLabels={{ B: 'B' }}
        note="$\\triangle ABC$ vuông tại $A$ ($AB = 3,\\ AC = 4,\\ BC = 5$): $\\sin B = \\frac{AC}{BC} = \\frac{4}{5}$."
      />
    );
  }
  if (q.id === 't9-c4-b12-mcq-1' || q.id === 't9-c4-b12-short-1') {
    const isShort = q.id === 't9-c4-b12-short-1';
    return (
      <ExactTriangleSVG
        compact={compact}
        a={isShort ? 10 : 12}
        b={isShort ? 8 : 12 * Math.cos((30 * Math.PI) / 180)}
        c={isShort ? 6 : 6}
        rightAt="A"
        sideLabels={
          isShort
            ? { a: 'BC = 10 cm', b: 'AC = 8 cm', c: 'AB = 6 cm' }
            : { a: 'BC = 12', c: 'AB = 6' }
        }
        angleLabels={isShort ? {} : { C: '30°' }}
        note={
          isShort
            ? 'Tam giác vuông cạnh huyền $10\\text{ cm}$, cạnh góc vuông $6\\text{ cm} \\Rightarrow AC = 8\\text{ cm}$.'
            : 'Cạnh đối góc $30^\\circ$ bằng $BC \\cdot \\sin 30^\\circ = 12 \\cdot \\frac{1}{2} = 6$.'
        }
      />
    );
  }
  if (q.id === 't9-c5-b15-short-1') {
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        circles={[{ cx: 0, cy: 0, r: 5, color: '#2563eb' }]}
        segments={[
          { from: [-4, 3], to: [4, 3], color: '#059669' },
          { from: [0, 0], to: [0, 3], color: '#dc2626', dashed: true },
        ]}
        points={[
          { label: 'O', x: 0, y: 0, color: '#1e293b' },
          { label: 'H', x: 0, y: 3, color: '#dc2626' },
        ]}
        fixedBounds={{ xMin: -6, xMax: 6, yMin: -6, yMax: 6 }}
        note="Khoảng cách $OH = 3\\text{ cm}$, bán kính $R = 5\\text{ cm} \\Rightarrow AB = 2\\sqrt{5^2 - 3^2} = 8\\text{ cm}$."
      />
    );
  }
  if (q.id === 't9-c6-b18-mcq-1' || q.id === 't9-c6-b18-short-1') {
    const a = q.id === 't9-c6-b18-short-1' ? 2 : 0.5;
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        parabolas={[{ a, b: 0, c: 0, color: '#2563eb', showVertex: true, showAxis: true }]}
        points={
          q.id === 't9-c6-b18-short-1'
            ? [{ label: '(2;8)', x: 2, y: 8, color: '#dc2626' }]
            : [{ label: '(2;2)', x: 2, y: 2, color: '#dc2626' }]
        }
        fixedBounds={{ xMin: -3.5, xMax: 3.5, yMin: -1, yMax: q.id === 't9-c6-b18-short-1' ? 9 : 4 }}
        note={
          q.id === 't9-c6-b18-short-1'
            ? 'Đồ thị $y = 2x^2$ đi qua điểm $(2; 8)$.'
            : 'Đồ thị $y = \\frac{1}{2}x^2$ nhận $Oy$ làm trục đối xứng và hướng lên trên.'
        }
      />
    );
  }
  if (q.id === 't9-c8-b25-mcq-1' || q.id === 't9-c8-b26-mcq-1') {
    return (
      <ExactCombinatoricsProbSVG
        kind="coin_tree"
        compact={compact}
        note="Biểu diễn kết quả đồng khả năng của phép thử ngẫu nhiên."
      />
    );
  }
  if (q.id === 't9-c9-b28-mcq-1') {
    return (
      <ExactTriangleSVG
        compact={compact}
        a={6}
        b={6}
        c={6}
        sideLabels={{ a: '6', b: '6', c: '6' }}
        showCircumcircle
        note="Tam giác đều cạnh $a$ có bán kính đường tròn ngoại tiếp $R = \\frac{a\\sqrt{3}}{3}$."
      />
    );
  }

  /* --- 2. DYNAMIC COORDINATE PARSER for Oxy points --- */
  const pts = extractNamedPoints(prompt);
  if (pts.length >= 2) {
    const segments: { from: [number, number]; to: [number, number]; color?: string; dashed?: boolean }[] = [];
    if (pts.length === 2) {
      segments.push({ from: [pts[0].x, pts[0].y], to: [pts[1].x, pts[1].y], color: '#2563eb' });
    }
    return (
      <ExactCoordinatePlaneSVG
        compact={compact}
        points={pts}
        segments={segments}
        note="Biểu diễn tọa độ các điểm trên mặt phẳng tọa độ $Oxy$."
      />
    );
  }

  return null;
}
