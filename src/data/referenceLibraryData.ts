import { Question, StudyGuideSgkItem, StudyGuideTheoryItem } from '../types/math';
import { TOAN9_BANK_HK1 } from './toan9BankHK1';
import { TOAN9_BANK_HK2 } from './toan9BankHK2';

export type ReferenceDocKind = 'study_guide' | 'exam';
export type ReferenceSemester = 'hk1' | 'hk2';
export type ReferenceExamPeriod = 'gk1' | 'ck1' | 'gk2' | 'ck2';

export const REFERENCE_PERIOD_META: Array<{
  id: ReferenceExamPeriod;
  label: string;
  shortLabel: string;
  semester: ReferenceSemester;
}> = [
  { id: 'gk1', label: 'Giữa kì 1', shortLabel: 'GK1', semester: 'hk1' },
  { id: 'ck1', label: 'Cuối kì 1', shortLabel: 'CK1', semester: 'hk1' },
  { id: 'gk2', label: 'Giữa kì 2', shortLabel: 'GK2', semester: 'hk2' },
  { id: 'ck2', label: 'Cuối kì 2', shortLabel: 'CK2', semester: 'hk2' },
];

export const REFERENCE_PERIOD_LABELS: Record<ReferenceExamPeriod, string> = {
  gk1: 'Giữa kì 1',
  ck1: 'Cuối kì 1',
  gk2: 'Giữa kì 2',
  ck2: 'Cuối kì 2',
};

export interface ReferenceLibraryDoc {
  id: string;
  kind: ReferenceDocKind;
  semester: ReferenceSemester;
  semesterLabel: string;
  examPeriods: ReferenceExamPeriod[];
  title: string;
  subtitle: string;
  scopeSummary: string;
  chapterFilter: string;
  durationMinutes: number;
  examCode: string;
  schoolYear: string;
  tags: string[];
  theoryItems?: StudyGuideTheoryItem[];
  sgkExercises?: StudyGuideSgkItem[];
  questions: Question[];
  pointsConfig: {
    mcq: number;
    true_false: number;
    short_answer: number;
    essay: number;
  };
}

const byIds = (pool: Question[], ids: string[]): Question[] => {
  const map = new Map(pool.map((q) => [q.id, q]));
  return ids.map((id) => map.get(id)).filter((q): q is Question => Boolean(q));
};

export const REFERENCE_LIBRARY_DOCS: ReferenceLibraryDoc[] = [
  // =========================================================================
  // 1. ĐỀ CƯƠNG ÔN TẬP GIỮA HỌC KÌ I (CHƯƠNG I, II, III, MỞ ĐẦU CHƯƠNG IV)
  // =========================================================================
  {
    id: 'ref_dc_gk1',
    kind: 'study_guide',
    semester: 'hk1',
    semesterLabel: 'Học kì I',
    examPeriods: ['gk1'],
    title: 'Đề cương ôn tập Giữa Học kì I – Toán 9 (KNTT)',
    subtitle: 'Tổng hợp trọng tâm Chương I, II, III và mở đầu Chương IV kèm bài tập mẫu có lời giải',
    scopeSummary: 'Chương I (Hệ PT bậc nhất hai ẩn) · Chương II (PT & BPT bậc nhất một ẩn) · Chương III (Căn bậc hai) · Chương IV (Tỉ số lượng giác)',
    chapterFilter: 'chuong-1',
    durationMinutes: 60,
    examCode: 'DC-GK1',
    schoolYear: '2026-2027',
    tags: ['Giữa kì I', 'Đề cương chuẩn', 'Có lời giải'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.5 },
    theoryItems: [
      {
        chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
        lessonTitle: 'Giải hệ phương trình bằng phương pháp thế, cộng đại số & lập hệ',
        summary: 'Nghiệm của hệ là cặp số (x₀; y₀) đồng thời thỏa mãn cả hai phương trình bậc nhất hai ẩn.',
        keyFormulas: [
          {
            name: 'Phương trình bậc nhất hai ẩn',
            formula: 'ax + by = c \\quad (a \\ne 0 \\text{ hoặc } b \\ne 0)',
            note: 'Tập nghiệm biểu diễn trên mặt phẳng tọa độ là một đường thẳng.',
          },
          {
            name: 'Phương pháp giải hệ phương trình',
            formula: '\\begin{cases} a_1x + b_1y = c_1 \\\\ a_2x + b_2y = c_2 \\end{cases}',
            note: 'Dùng phương pháp thế hoặc cộng đại số để khử bớt một ẩn.',
          },
        ],
        keyPoints: [
          'Nhân hệ số thích hợp hai vế để hệ số của x hoặc y đối nhau rồi cộng đại số.',
          'Khi giải bài toán bằng cách lập hệ, nhớ đặt điều kiện xác định (nguyên dương, khác 0, lớn hơn vận tốc dòng nước...).',
        ],
      },
      {
        chapterTitle: 'Chương II & III: Bất phương trình bậc nhất một ẩn & Căn thức bậc hai',
        lessonTitle: 'Điều kiện xác định và hằng đẳng thức căn bậc hai',
        summary: 'Giải phương trình tích, phương trình chứa ẩn ở mẫu, bất phương trình bậc nhất một ẩn và biến đổi căn thức.',
        keyFormulas: [
          {
            name: 'Hằng đẳng thức căn bậc hai',
            formula: '\\sqrt{A^2} = |A| = \\begin{cases} A & \\text{khi } A \\ge 0 \\\\ -A & \\text{khi } A < 0 \\end{cases}',
            note: 'Luôn kiểm tra dấu biểu thức bên trong dấu giá trị tuyệt đối.',
          },
          {
            name: 'Đổi chiều bất đẳng thức',
            formula: 'ax < b \\Leftrightarrow x > \\dfrac{b}{a} \\quad (\\text{với } a < 0)',
            note: 'Nhân hoặc chia hai vế cho số âm phải đổi chiều bất đẳng thức.',
          },
        ],
        keyPoints: [
          'Với phương trình chứa ẩn ở mẫu, bắt buộc tìm ĐKXĐ và đối chiếu loại nghiệm ngoại lai.',
        ],
      },
    ],
    sgkExercises: [
      {
        number: 'Bài 1.7',
        lessonTitle: 'Giải hệ hai phương trình bậc nhất hai ẩn',
        chapterTitle: 'Chương I: Phương trình và hệ hai phương trình bậc nhất hai ẩn',
        question: 'Giải hệ phương trình $\\begin{cases} 3x + 2y = 7 \\\\ 2x - 2y = 3 \\end{cases}$.',
        solution: 'Cộng từng vế hai phương trình: $5x = 10 \\Rightarrow x = 2$. Thay $x = 2$ vào phương trình đầu: $6 + 2y = 7 \\Rightarrow y = \\dfrac{1}{2}$. Vậy nghiệm là $(2; \\dfrac{1}{2})$.',
        difficulty: 'NB',
      },
      {
        number: 'Bài 3.3',
        lessonTitle: 'Biến đổi căn thức bậc hai',
        chapterTitle: 'Chương III: Căn bậc hai và căn bậc ba',
        question: 'Rút gọn biểu thức $\\sqrt{27} - 2\\sqrt{12} + \\sqrt{75}$.',
        solution: '$3\\sqrt{3} - 4\\sqrt{3} + 5\\sqrt{3} = 4\\sqrt{3}$.',
        difficulty: 'TH',
      },
    ],
    questions: byIds(TOAN9_BANK_HK1, [
      't9-c1-b1-mcq-1',
      't9-c1-b2-mcq-1',
      't9-c2-b4-mcq-1',
      't9-c3-b7-mcq-1',
      't9-c1-b1-tf-1',
      't9-c2-b4-tf-1',
      't9-c1-b2-short-1',
      't9-c2-b6-short-1',
      't9-c1-b3-essay-1',
    ]),
  },

  // =========================================================================
  // 2. ĐỀ KIỂM TRA GIỮA HỌC KÌ I
  // =========================================================================
  {
    id: 'ref_de_gk1',
    kind: 'exam',
    semester: 'hk1',
    semesterLabel: 'Học kì I',
    examPeriods: ['gk1'],
    title: 'Đề kiểm tra tham khảo Giữa Học kì I – Toán 9 (Đề số 01)',
    subtitle: 'Cấu trúc chuẩn 90 phút gồm Trắc nghiệm, Đúng/Sai, Trả lời ngắn và Tự luận',
    scopeSummary: 'Chương I (Hệ phương trình) · Chương II (PT & BPT bậc nhất) · Chương III (Căn bậc hai) · Chương IV (Tỉ số lượng giác)',
    chapterFilter: 'giua-hk1',
    durationMinutes: 90,
    examCode: '911',
    schoolYear: '2026-2027',
    tags: ['Giữa kì I', 'Đề thi mẫu', 'Có đáp án'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.5 },
    questions: byIds(TOAN9_BANK_HK1, [
      't9-c1-b1-mcq-1',
      't9-c1-b1-mcq-2',
      't9-c1-b1-mcq-3',
      't9-c1-b2-mcq-1',
      't9-c1-b3-mcq-1',
      't9-c2-b4-mcq-1',
      't9-c2-b4-mcq-2',
      't9-c2-b5-mcq-1',
      't9-c3-b7-mcq-1',
      't9-c3-b7-mcq-2',
      't9-c3-b8-mcq-1',
      't9-c4-b11-mcq-1',
      't9-c1-b1-tf-1',
      't9-c2-b4-tf-1',
      't9-c1-b2-short-1',
      't9-c2-b6-short-1',
      't9-c1-b3-essay-1',
    ]),
  },

  // =========================================================================
  // 3. ĐỀ CƯƠNG ÔN TẬP CUỐI HỌC KÌ I (CHƯƠNG I - V)
  // =========================================================================
  {
    id: 'ref_dc_ck1',
    kind: 'study_guide',
    semester: 'hk1',
    semesterLabel: 'Học kì I',
    examPeriods: ['ck1'],
    title: 'Đề cương ôn tập Cuối Học kì I – Toán 9 (KNTT)',
    subtitle: 'Hệ thống toàn bộ kiến thức HK I từ Chương I đến Chương V (Đường tròn)',
    scopeSummary: 'Hệ PT bậc nhất · BPT bậc nhất · Căn bậc hai & căn bậc ba · Hệ thức lượng tam giác vuông · Đường tròn',
    chapterFilter: 'chuong-5',
    durationMinutes: 90,
    examCode: 'DC-CK1',
    schoolYear: '2026-2027',
    tags: ['Cuối kì I', 'Đề cương tổng hợp', 'Hình học đường tròn'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    theoryItems: [
      {
        chapterTitle: 'Chương IV: Hệ thức lượng trong tam giác vuông',
        lessonTitle: 'Tỉ số lượng giác & Giải tam giác vuông',
        summary: 'Vận dụng sin, cos, tan, cot để tính cạnh, góc và giải các bài toán thực tế đo chiều cao, khoảng cách.',
        keyFormulas: [
          {
            name: 'Định nghĩa tỉ số lượng giác (góc nhọn B)',
            formula: '\\sin B = \\dfrac{\\text{đối}}{\\text{huyền}}, \\; \\cos B = \\dfrac{\\text{kề}}{\\text{huyền}}, \\; \\tan B = \\dfrac{\\text{đối}}{\\text{kề}}, \\; \\cot B = \\dfrac{\\text{kề}}{\\text{đối}}',
            note: 'Mẹo nhớ: Sin đi học, Cos không hư, Tan đoàn kết, Cot kết đoàn.',
          },
        ],
        keyPoints: [
          'Hai góc phụ nhau thì sin góc này bằng cos góc kia, tan góc này bằng cot góc kia.',
        ],
      },
      {
        chapterTitle: 'Chương V: Đường tròn',
        lessonTitle: 'Độ dài cung, hình quạt tròn & Hai tiếp tuyến cắt nhau',
        summary: 'Tính chất đối xứng của đường tròn, vị trí tương đối giữa đường thẳng và đường tròn, tính chất hai tiếp tuyến cắt nhau.',
        keyFormulas: [
          {
            name: 'Độ dài cung & Diện tích hình quạt tròn',
            formula: 'l = \\dfrac{\\pi R n}{180}; \\qquad S_q = \\dfrac{\\pi R^2 n}{360} = \\dfrac{l \\cdot R}{2}',
            note: 'n là số đo cung (tính bằng độ).',
          },
          {
            name: 'Hai tiếp tuyến cắt nhau tại M',
            formula: 'MA = MB, \\quad MO \\text{ là tia phân giác } \\widehat{AMB}',
            note: 'Đồng thời MO là đường trung trực của dây nối hai tiếp điểm AB.',
          },
        ],
        keyPoints: [
          'Đường nối tâm hai đường tròn tiếp xúc đi qua tiếp điểm.',
        ],
      },
    ],
    questions: byIds(TOAN9_BANK_HK1, [
      't9-c1-b2-mcq-2',
      't9-c2-b6-mcq-1',
      't9-c3-b9-mcq-1',
      't9-c4-b12-mcq-1',
      't9-c5-b15-mcq-1',
      't9-c5-b17-mcq-1',
      't9-c3-b9-tf-1',
      't9-c4-b12-tf-1',
      't9-c5-b16-tf-1',
      't9-c4-b12-short-1',
      't9-c5-b15-short-1',
      't9-c3-b9-essay-1',
      't9-c5-b16-essay-1',
    ]),
  },

  // =========================================================================
  // 4. ĐỀ KIỂM TRA CUỐI HỌC KÌ I
  // =========================================================================
  {
    id: 'ref_de_ck1',
    kind: 'exam',
    semester: 'hk1',
    semesterLabel: 'Học kì I',
    examPeriods: ['ck1'],
    title: 'Đề kiểm tra tham khảo Cuối Học kì I – Toán 9 (Đề số 01)',
    subtitle: 'Đề thi tổng hợp HK I theo cấu trúc chuẩn GDPT 2018 có lời giải chi tiết',
    scopeSummary: 'Tổng hợp toàn bộ Chương I – Chương V Toán 9 Tập 1',
    chapterFilter: 'cuoi-hk1',
    durationMinutes: 90,
    examCode: '912',
    schoolYear: '2026-2027',
    tags: ['Cuối kì I', 'Đề thi mẫu', 'Có đáp án'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    questions: byIds(TOAN9_BANK_HK1, [
      't9-c1-b2-mcq-2',
      't9-c1-b2-mcq-3',
      't9-c2-b6-mcq-1',
      't9-c2-b6-mcq-2',
      't9-c3-b7-mcq-3',
      't9-c3-b9-mcq-1',
      't9-c3-b10-mcq-1',
      't9-c4-b11-mcq-2',
      't9-c4-b12-mcq-1',
      't9-c5-b13-mcq-1',
      't9-c5-b15-mcq-1',
      't9-c5-b17-mcq-1',
      't9-c3-b9-tf-1',
      't9-c4-b12-tf-1',
      't9-c5-b16-tf-1',
      't9-c3-b9-short-1',
      't9-c5-b15-short-1',
      't9-c4-b12-essay-1',
      't9-c5-b16-essay-1',
    ]),
  },

  // =========================================================================
  // 5. ĐỀ CƯƠNG ÔN TẬP GIỮA HỌC KÌ II (CHƯƠNG VI - VIII)
  // =========================================================================
  {
    id: 'ref_dc_gk2',
    kind: 'study_guide',
    semester: 'hk2',
    semesterLabel: 'Học kì II',
    examPeriods: ['gk2'],
    title: 'Đề cương ôn tập Giữa Học kì II – Toán 9 (KNTT)',
    subtitle: 'Trọng tâm Parabol y = ax², Phương trình bậc hai, Định lí Viète & Thống kê',
    scopeSummary: 'Chương VI (Hàm số y = ax² & PT bậc hai) · Chương VII (Tần số & tần số tương đối) · Chương VIII (Mở đầu Xác suất)',
    chapterFilter: 'chuong-6',
    durationMinutes: 60,
    examCode: 'DC-GK2',
    schoolYear: '2026-2027',
    tags: ['Giữa kì II', 'Viète & Parabol', 'Có lời giải'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    theoryItems: [
      {
        chapterTitle: 'Chương VI: Hàm số y = ax² (a ≠ 0). Phương trình bậc hai một ẩn',
        lessonTitle: 'Công thức nghiệm & Định lí Viète',
        summary: 'Giải phương trình bậc hai, biện luận nghiệm theo tham số và tính giá trị biểu thức đối xứng giữa hai nghiệm.',
        keyFormulas: [
          {
            name: 'Công thức nghiệm phương trình ax² + bx + c = 0 (a ≠ 0)',
            formula: '\\Delta = b^2 - 4ac; \\quad \\Delta > 0 \\Rightarrow x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}',
            note: 'Khi b = 2b\', dùng Δ\' = b\'² - ac để tính gọn hơn.',
          },
          {
            name: 'Định lí Viète',
            formula: 'S = x_1 + x_2 = -\\dfrac{b}{a}; \\qquad P = x_1 x_2 = \\dfrac{c}{a}',
            note: 'Luôn kiểm tra điều kiện Δ ≥ 0 trước khi áp dụng Viète.',
          },
        ],
        keyPoints: [
          'Nếu a + b + c = 0 thì phương trình có nghiệm x₁ = 1, x₂ = c/a.',
          'Nếu a - b + c = 0 thì phương trình có nghiệm x₁ = -1, x₂ = -c/a.',
        ],
      },
    ],
    questions: byIds(TOAN9_BANK_HK2, [
      't9-c6-b18-mcq-1',
      't9-c6-b18-mcq-2',
      't9-c6-b19-mcq-1',
      't9-c6-b20-mcq-1',
      't9-c7-b22-mcq-1',
      't9-c7-b23-mcq-1',
      't9-c6-b18-tf-1',
      't9-c7-b23-tf-1',
      't9-c6-b20-short-1',
      't9-c6-b21-essay-1',
    ]),
  },

  // =========================================================================
  // 6. ĐỀ KIỂM TRA GIỮA HỌC KÌ II
  // =========================================================================
  {
    id: 'ref_de_gk2',
    kind: 'exam',
    semester: 'hk2',
    semesterLabel: 'Học kì II',
    examPeriods: ['gk2'],
    title: 'Đề kiểm tra tham khảo Giữa Học kì II – Toán 9 (Đề số 01)',
    subtitle: 'Đề mẫu ôn tập giữa kì II bám sát chương trình Tập 2 KNTT',
    scopeSummary: 'Chương VI (Parabol, PT bậc hai, Viète) · Chương VII (Tần số) · Chương VIII (Xác suất)',
    chapterFilter: 'giua-hk2',
    durationMinutes: 90,
    examCode: '921',
    schoolYear: '2026-2027',
    tags: ['Giữa kì II', 'Đề thi mẫu', 'Có đáp án'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    questions: byIds(TOAN9_BANK_HK2, [
      't9-c6-b18-mcq-1',
      't9-c6-b18-mcq-2',
      't9-c6-b19-mcq-1',
      't9-c6-b19-mcq-2',
      't9-c6-b20-mcq-1',
      't9-c6-b20-mcq-2',
      't9-c7-b22-mcq-1',
      't9-c7-b23-mcq-1',
      't9-c8-b25-mcq-1',
      't9-c6-b18-tf-1',
      't9-c7-b23-tf-1',
      't9-c6-b20-short-1',
      't9-c6-b18-short-1',
      't9-c6-b21-essay-1',
    ]),
  },

  // =========================================================================
  // 7. ĐỀ CƯƠNG ÔN TẬP CUỐI HỌC KÌ II & ÔN THI VÀO LỚP 10 (CHƯƠNG VI - X)
  // =========================================================================
  {
    id: 'ref_dc_ck2',
    kind: 'study_guide',
    semester: 'hk2',
    semesterLabel: 'Học kì II',
    examPeriods: ['ck2'],
    title: 'Đề cương ôn tập Cuối Học kì II – Toán 9 (KNTT)',
    subtitle: 'Tổng hợp đầy đủ Hình học Tứ giác nội tiếp, Hình khối thực tiễn, Viète & Xác suất',
    scopeSummary: 'Chương VI (Hàm số & PT bậc hai) · Chương VII–VIII (Thống kê & Xác suất) · Chương IX (Đường tròn ngoại/nội tiếp) · Chương X (Hình trụ, nón, cầu)',
    chapterFilter: 'chuong-9',
    durationMinutes: 90,
    examCode: 'DC-CK2',
    schoolYear: '2026-2027',
    tags: ['Cuối kì II', 'Ôn thi vào 10', 'Đề cương chuẩn'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    theoryItems: [
      {
        chapterTitle: 'Chương IX: Đường tròn ngoại tiếp và đường tròn nội tiếp',
        lessonTitle: 'Góc nội tiếp, Tứ giác nội tiếp & Đa giác đều',
        summary: 'Nhận biết và chứng minh tứ giác nội tiếp, tính góc nội tiếp và phép quay giữ nguyên đa giác đều.',
        keyFormulas: [
          {
            name: 'Tính chất tứ giác nội tiếp ABCD',
            formula: '\\widehat{A} + \\widehat{C} = \\widehat{B} + \\widehat{D} = 180^\\circ',
            note: 'Dấu hiệu hay dùng: tổng hai góc đối bằng 180° hoặc hai đỉnh kề cùng nhìn một cạnh dưới hai góc bằng nhau.',
          },
        ],
        keyPoints: [
          'Góc nội tiếp chắn nửa đường tròn bằng 90°.',
        ],
      },
      {
        chapterTitle: 'Chương X: Một số hình khối trong thực tiễn',
        lessonTitle: 'Hình trụ, Hình nón và Hình cầu',
        summary: 'Các công thức tính diện tích xung quanh và thể tích các khối tròn xoay.',
        keyFormulas: [
          {
            name: 'Hình trụ (r, h)',
            formula: 'S_{xq} = 2\\pi rh; \\qquad V = \\pi r^2 h',
            note: 'Chiều cao h bằng độ dài đường sinh l.',
          },
          {
            name: 'Hình nón (r, h, l) và Hình cầu (R)',
            formula: 'S_{xq\\text{ nón}} = \\pi rl, \\; V_{\\text{nón}} = \\dfrac{1}{3}\\pi r^2 h; \\qquad S_{\\text{cầu}} = 4\\pi R^2, \\; V_{\\text{cầu}} = \\dfrac{4}{3}\\pi R^3',
            note: 'Với hình nón: l² = r² + h².',
          },
        ],
        keyPoints: [
          'Phân biệt rõ bán kính đáy r và đường kính d = 2r khi tính toán.',
        ],
      },
    ],
    questions: byIds(TOAN9_BANK_HK2, [
      't9-c6-b20-tf-1',
      't9-c8-b26-mcq-1',
      't9-c9-b27-mcq-1',
      't9-c9-b29-mcq-1',
      't9-c9-b29-tf-1',
      't9-c10-b31-mcq-1',
      't9-c10-b32-mcq-1',
      't9-c10-b32-tf-1',
      't9-c9-b27-short-1',
      't9-c10-b31-short-1',
      't9-c9-b29-essay-1',
    ]),
  },

  // =========================================================================
  // 8. ĐỀ KIỂM TRA CUỐI HỌC KÌ II
  // =========================================================================
  {
    id: 'ref_de_ck2',
    kind: 'exam',
    semester: 'hk2',
    semesterLabel: 'Học kì II',
    examPeriods: ['ck2'],
    title: 'Đề kiểm tra tham khảo Cuối Học kì II – Toán 9 (Đề số 01)',
    subtitle: 'Đề tổng hợp Cuối kì II chuẩn GDPT 2018 & định hướng ôn thi vào lớp 10',
    scopeSummary: 'Tổng hợp toàn bộ Chương VI – Chương X Toán 9 Tập 2',
    chapterFilter: 'cuoi-hk2',
    durationMinutes: 90,
    examCode: '922',
    schoolYear: '2026-2027',
    tags: ['Cuối kì II', 'Đề thi mẫu', 'Có đáp án'],
    pointsConfig: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    questions: byIds(TOAN9_BANK_HK2, [
      't9-c6-b19-mcq-2',
      't9-c6-b20-mcq-2',
      't9-c7-b24-mcq-1',
      't9-c8-b26-mcq-1',
      't9-c9-b27-mcq-1',
      't9-c9-b28-mcq-1',
      't9-c9-b29-mcq-1',
      't9-c9-b30-mcq-1',
      't9-c10-b31-mcq-1',
      't9-c10-b31-mcq-2',
      't9-c10-b32-mcq-1',
      't9-c6-b20-tf-1',
      't9-c8-b26-tf-1',
      't9-c9-b29-tf-1',
      't9-c10-b32-tf-1',
      't9-c7-b24-short-1',
      't9-c8-b26-short-1',
      't9-c9-b27-short-1',
      't9-c10-b31-short-1',
      't9-c6-b21-essay-1',
      't9-c9-b29-essay-1',
    ]),
  },
];
