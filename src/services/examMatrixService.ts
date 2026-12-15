import { TOAN_9_CHAPTERS } from '../data/toan9Curriculum';
import {
  Difficulty,
  ExamConfig,
  ExamMatrixPresetId,
  ExamMatrixRow,
  MatrixCellCounts,
  MatrixLevelMode,
  MatrixQuestionAssignment,
  MatrixShortageItem,
  Question,
  QuestionType,
} from '../types/math';
import { seededRandom, shuffleArray } from './storageService';
import { normalizeClientAiErrorMessage } from '../utils/aiError';

export const DIFFICULTIES: Difficulty[] = ['NB', 'TH', 'VD', 'VDC'];
export const DIFFICULTIES_3_LEVELS: Difficulty[] = ['NB', 'TH', 'VD'];
export const QUESTION_TYPES: QuestionType[] = ['mcq', 'true_false', 'short_answer', 'essay'];

export const DIFFICULTY_META: Record<
  Difficulty,
  { code: Difficulty; label: string; shortLabel: string; targetPct: number }
> = {
  NB: { code: 'NB', label: 'Nhận biết', shortLabel: 'NB', targetPct: 40 },
  TH: { code: 'TH', label: 'Thông hiểu', shortLabel: 'TH', targetPct: 30 },
  VD: { code: 'VD', label: 'Vận dụng', shortLabel: 'VD', targetPct: 20 },
  VDC: { code: 'VDC', label: 'Vận dụng cao', shortLabel: 'VDC', targetPct: 10 },
};

export const DIFFICULTY_META_3_LEVELS: Record<
  'NB' | 'TH' | 'VD',
  { code: Difficulty; label: string; shortLabel: string; targetPct: number }
> = {
  NB: { code: 'NB', label: 'Biết', shortLabel: 'Biết', targetPct: 40 },
  TH: { code: 'TH', label: 'Hiểu', shortLabel: 'Hiểu', targetPct: 30 },
  VD: { code: 'VD', label: 'Vận dụng', shortLabel: 'VD', targetPct: 30 },
};

export function getActiveDifficulties(levelMode: MatrixLevelMode = '4_levels'): Difficulty[] {
  return levelMode === '3_levels' ? DIFFICULTIES_3_LEVELS : DIFFICULTIES;
}

export function getDifficultyMeta(
  diff: Difficulty,
  levelMode: MatrixLevelMode = '4_levels'
): { code: Difficulty; label: string; shortLabel: string; targetPct: number } {
  if (levelMode === '3_levels') {
    if (diff === 'NB' || diff === 'TH') return DIFFICULTY_META_3_LEVELS[diff];
    return DIFFICULTY_META_3_LEVELS.VD;
  }
  return DIFFICULTY_META[diff];
}

export function normalizeRowsForLevelMode(
  rows: ExamMatrixRow[],
  levelMode: MatrixLevelMode
): ExamMatrixRow[] {
  if (levelMode !== '3_levels') return rows;
  return rows.map((row) => {
    const hasVdc = QUESTION_TYPES.some((t) => (row.levels.VDC?.[t] || 0) > 0);
    if (!hasVdc) return row;
    const mergedVd = { ...row.levels.VD };
    QUESTION_TYPES.forEach((t) => {
      mergedVd[t] = (mergedVd[t] || 0) + (row.levels.VDC?.[t] || 0);
    });
    return {
      ...row,
      levels: {
        ...row.levels,
        VD: mergedVd,
        VDC: createEmptyCellCounts(),
      },
    };
  });
}

export const PART_META: Record<
  QuestionType,
  { type: QuestionType; partCode: string; label: string; shortLabel: string; defaultPoints: number }
> = {
  mcq: {
    type: 'mcq',
    partCode: 'Phần I',
    label: 'Trắc nghiệm 4 lựa chọn',
    shortLabel: 'P.I (TN)',
    defaultPoints: 0.25,
  },
  true_false: {
    type: 'true_false',
    partCode: 'Phần II',
    label: 'Trắc nghiệm Đúng/Sai',
    shortLabel: 'P.II (Đ/S)',
    defaultPoints: 1.0,
  },
  short_answer: {
    type: 'short_answer',
    partCode: 'Phần III',
    label: 'Trả lời ngắn',
    shortLabel: 'P.III (TLN)',
    defaultPoints: 0.5,
  },
  essay: {
    type: 'essay',
    partCode: 'Phần IV',
    label: 'Tự luận',
    shortLabel: 'P.IV (TL)',
    defaultPoints: 1.0,
  },
};

export function createEmptyCellCounts(): MatrixCellCounts {
  return {
    mcq: 0,
    true_false: 0,
    short_answer: 0,
    essay: 0,
  };
}

export function createEmptyLevels(): Record<Difficulty, MatrixCellCounts> {
  return {
    NB: createEmptyCellCounts(),
    TH: createEmptyCellCounts(),
    VD: createEmptyCellCounts(),
    VDC: createEmptyCellCounts(),
  };
}

export const LESSON_SPEC_OBJECTIVES: Record<string, string> = {
  'bai-1': [
    'Biết: Nhận biết khái niệm phương trình bậc nhất hai ẩn ax + by = c và hệ hai phương trình bậc nhất hai ẩn.',
    'Hiểu: Kiểm tra cặp số (x₀; y₀) có là nghiệm của phương trình hoặc hệ phương trình hay không; viết nghiệm tổng quát.',
    'Vận dụng: Biểu diễn hình học tập nghiệm trên mặt phẳng tọa độ Oxy và xác định tham số qua nghiệm cho trước.',
  ].join('\n'),
  'bai-2': [
    'Biết: Nêu hai phương pháp giải hệ phương trình bậc nhất hai ẩn (thế và cộng đại số) và dấu hiệu số nghiệm.',
    'Hiểu: Giải thành thạo hệ hai phương trình bậc nhất hai ẩn bằng phương pháp thế hoặc cộng đại số.',
    'Vận dụng: Giải hệ phương trình bằng cách đặt ẩn phụ hoặc tìm tham số m để hệ có nghiệm duy nhất thỏa điều kiện.',
  ].join('\n'),
  'bai-3': [
    'Biết: Xác định được các bước giải bài toán thực tế bằng cách lập hệ phương trình bậc nhất hai ẩn.',
    'Hiểu: Chọn ẩn, đặt điều kiện và thiết lập được hệ hai phương trình biểu diễn mối quan hệ đề bài.',
    'Vận dụng: Giải hoàn chỉnh các bài toán chuyển động, năng suất (làm chung – làm riêng), phần trăm, cấu tạo số.',
  ].join('\n'),
  'bai-4': [
    'Biết: Nhận biết phương trình tích A(x)·B(x) = 0 và phương trình chứa ẩn ở mẫu.',
    'Hiểu: Tìm ĐKXĐ, giải phương trình tích và phương trình chứa ẩn ở mẫu quy về phương trình bậc nhất một ẩn.',
    'Vận dụng: Giải quyết phương trình quy về bậc nhất chứa biểu thức phân thức phức tạp và đối chiếu ĐKXĐ.',
  ].join('\n'),
  'bai-5': [
    'Biết: Nhận biết bất đẳng thức và phát biểu tính chất bắc cầu, liên hệ giữa thứ tự với phép cộng và phép nhân.',
    'Hiểu: So sánh các biểu thức đại số dựa trên bất đẳng thức cho trước.',
    'Vận dụng: Chứng minh một số bất đẳng thức đơn giản bằng phương pháp xét hiệu hoặc hằng đẳng thức.',
  ].join('\n'),
  'bai-6': [
    'Biết: Nhận biết bất phương trình bậc nhất một ẩn ax + b > 0 (<, ≤, ≥) và nghiệm của bất phương trình.',
    'Hiểu: Giải thành thạo bất phương trình bậc nhất một ẩn và biểu diễn tập nghiệm trên trục số.',
    'Vận dụng: Giải bất phương trình quy về bậc nhất một ẩn và bài toán thực tiễn dẫn đến bất phương trình.',
  ].join('\n'),
  'bai-7': [
    'Biết: Nêu định nghĩa căn bậc hai, căn bậc hai số học, ĐKXĐ của căn thức √A và hằng đẳng thức √(A²) = |A|.',
    'Hiểu: Tìm ĐKXĐ của biểu thức chứa √A và tính giá trị, rút gọn biểu thức dạng √(A²).',
    'Vận dụng: Rút gọn biểu thức chứa nhiều căn thức kết hợp xét dấu biểu thức trong giá trị tuyệt đối.',
  ].join('\n'),
  'bai-8': [
    'Biết: Viết được quy tắc khai căn bậc hai của một tích √(AB) = √A·√B và một thương √(A/B) = √A/√B.',
    'Hiểu: Tính giá trị hoặc rút gọn biểu thức số và chữ bằng phép nhân, phép chia căn thức bậc hai.',
    'Vận dụng: Kết hợp linh hoạt hai chiều tách – gộp căn trong rút gọn và so sánh biểu thức chứa căn.',
  ].join('\n'),
  'bai-9': [
    'Biết: Nhận biết các phép biến đổi đưa thừa số ra ngoài/vào trong dấu căn, khử mẫu và trục căn thức ở mẫu.',
    'Hiểu: Rút gọn biểu thức chứa căn đồng dạng và trục căn thức ở mẫu bằng biểu thức liên hợp.',
    'Vận dụng: Rút gọn biểu thức tổng hợp chứa √x kèm câu hỏi phụ tìm x nguyên, tìm GTLN/GTNN.',
  ].join('\n'),
  'bai-10': [
    'Biết: Nêu khái niệm căn bậc ba ∛a (xác định với mọi số thực a) và các tính chất cơ bản.',
    'Hiểu: Tính giá trị biểu thức chứa căn bậc ba và rút gọn các căn thức bậc ba đơn giản.',
    'Vận dụng: Giải bài toán thực tế về thể tích hình lập phương liên quan đến căn bậc ba.',
  ].join('\n'),
  'bai-11': [
    'Biết: Viết được định nghĩa sin, cos, tan, cot của góc nhọn trong tam giác vuông và bảng giá trị 30°, 45°, 60°.',
    'Hiểu: Tính tỉ số lượng giác góc nhọn, sử dụng tính chất hai góc phụ nhau (sin α = cos(90° − α)).',
    'Vận dụng: Tính giá trị biểu thức lượng giác và so sánh tỉ số lượng giác không dùng máy tính.',
  ].join('\n'),
  'bai-12': [
    'Biết: Nêu hệ thức liên hệ giữa cạnh góc vuông với cạnh huyền và với cạnh góc vuông còn lại qua tỉ số lượng giác.',
    'Hiểu: Giải tam giác vuông khi biết hai cạnh hoặc một cạnh và một góc nhọn.',
    'Vận dụng: Giải bài toán thực tế đo gián tiếp chiều cao, khoảng cách, góc nâng bằng tam giác vuông.',
  ].join('\n'),
  'bai-13': [
    'Biết: Nêu định nghĩa đường tròn (O; R), vị trí tương đối của một điểm đối với đường tròn và tính đối xứng.',
    'Hiểu: Chứng minh các điểm cùng thuộc một đường tròn (hình chữ nhật, tam giác vuông) và tính bán kính.',
    'Vận dụng: Sử dụng tính đối xứng tâm, đối xứng trục của đường tròn giải quyết bài toán hình học.',
  ].join('\n'),
  'bai-14': [
    'Biết: Phân biệt dây cung, đường kính, cung nhỏ, cung lớn và số đo cung theo góc ở tâm.',
    'Hiểu: Vận dụng liên hệ giữa đường kính và dây cung, tính khoảng cách từ tâm đến dây bằng Pythagore.',
    'Vận dụng: Chứng minh hệ thức độ dài liên quan đến dây cung và góc ở tâm trong đường tròn.',
  ].join('\n'),
  'bai-15': [
    'Biết: Viết công thức độ dài cung tròn l = πRn/180, diện tích hình quạt tròn S_q và hình vành khuyên S_vk.',
    'Hiểu: Tính chu vi, độ dài cung, diện tích hình quạt tròn và hình vành khuyên theo R, n°.',
    'Vận dụng: Giải bài toán thực tiễn tính diện tích phần gạch sọc, mặt cắt kiến trúc, thiết kế kĩ thuật.',
  ].join('\n'),
  'bai-16': [
    'Biết: Nêu 3 vị trí tương đối giữa đường thẳng và đường tròn (theo d và R), dấu hiệu tiếp tuyến.',
    'Hiểu: Chứng minh đường thẳng là tiếp tuyến và tính độ dài đoạn thẳng nhờ tính chất hai tiếp tuyến cắt nhau.',
    'Vận dụng: Phối hợp tính chất hai tiếp tuyến cắt nhau giải bài toán chứng minh vuông góc, đồng quy.',
  ].join('\n'),
  'bai-17': [
    'Biết: Nêu điều kiện đoạn nối tâm d = OO\' với R + r và |R − r| cho các vị trí tương đối của hai đường tròn.',
    'Hiểu: Xác định vị trí tương đối của hai đường tròn khi biết R, r và OO\'.',
    'Vận dụng: Tính độ dài dây chung, đoạn tiếp tuyến chung của hai đường tròn cắt nhau hoặc tiếp xúc nhau.',
  ].join('\n'),
  'bai-18': [
    'Biết: Nhận biết hàm số y = ax² (a ≠ 0), tính chất đồng biến/nghịch biến và đặc điểm đồ thị Parabol đỉnh O.',
    'Hiểu: Xác định hệ số a qua điểm thuộc đồ thị, lập bảng giá trị và vẽ Parabol y = ax².',
    'Vận dụng: Tìm giao điểm Parabol và đường thẳng y = mx + n; giải bài toán thực tế cổng chào, cầu vòm parabol.',
  ].join('\n'),
  'bai-19': [
    'Biết: Nhận biết phương trình bậc hai một ẩn ax² + bx + c = 0 (a ≠ 0), công thức nghiệm Δ và thu gọn Δ\'.',
    'Hiểu: Giải thành thạo phương trình bậc hai một ẩn và xác định số nghiệm theo Δ (hoặc Δ\').',
    'Vận dụng: Biện luận số nghiệm phương trình bậc hai theo tham số m.',
  ].join('\n'),
  'bai-20': [
    'Biết: Phát biểu hệ thức Viète x₁ + x₂ = −b/a, x₁x₂ = c/a và mẹo nhẩm nghiệm a + b + c = 0, a − b + c = 0.',
    'Hiểu: Tính giá trị biểu thức đối xứng của nghiệm và tìm hai số biết tổng S, tích P.',
    'Vận dụng: Tìm tham số m để phương trình có hai nghiệm phân biệt thỏa điều kiện đối xứng/bất đối xứng.',
  ].join('\n'),
  'bai-21': [
    'Biết: Nêu quy trình 3 bước giải bài toán thực tiễn quy về phương trình bậc hai một ẩn.',
    'Hiểu: Thiết lập phương trình bậc hai từ bài toán hình chữ nhật, tam giác vuông hoặc chuyển động cơ bản.',
    'Vận dụng: Giải bài toán chuyển động xuôi/ngược dòng, năng suất làm chung – làm riêng, lãi suất kép.',
  ].join('\n'),
  'bai-22': [
    'Biết: Nhận biết tần số mᵢ của giá trị xᵢ, cỡ mẫu N và hai dạng biểu đồ tần số (cột, đoạn thẳng).',
    'Hiểu: Lập bảng tần số từ mẫu số liệu thống kê và đọc thông tin từ biểu đồ tần số.',
    'Vận dụng: Rút ra nhận xét về xu hướng dữ liệu thực tiễn từ bảng và biểu đồ tần số.',
  ].join('\n'),
  'bai-23': [
    'Biết: Viết công thức tính tần số tương đối fᵢ = (mᵢ/N)·100% và công thức góc ở tâm biểu đồ quạt tròn.',
    'Hiểu: Lập bảng tần số tương đối và đọc, tính toán số liệu trên biểu đồ cột, biểu đồ hình quạt tròn.',
    'Vận dụng: So sánh cơ cấu dữ liệu hai mẫu số liệu khác cỡ mẫu dựa vào tần số tương đối.',
  ].join('\n'),
  'bai-24': [
    'Biết: Nhận biết nửa khoảng ghép nhóm [aᵢ; aᵢ₊₁), tần số nhóm và biểu đồ cột liền kề ghép nhóm.',
    'Hiểu: Phân loại dữ liệu vào các nhóm [a; b), lập bảng tần số và tần số tương đối ghép nhóm.',
    'Vận dụng: Đọc biểu đồ tần số tương đối ghép nhóm và tính tỉ lệ đạt ngưỡng trong thực tiễn.',
  ].join('\n'),
  'bai-25': [
    'Biết: Nêu khái niệm phép thử ngẫu nhiên, kết quả của phép thử và không gian mẫu Ω.',
    'Hiểu: Mô tả đúng các phần tử của không gian mẫu Ω và đếm n(Ω) (gieo xu, xúc xắc, lấy bi/thẻ).',
    'Vận dụng: Dùng sơ đồ hình cây hoặc bảng kê cặp để liệt kê đủ kết quả phép thử nhiều bước.',
  ].join('\n'),
  'bai-26': [
    'Biết: Nhận biết biến cố liên quan tới phép thử và công thức xác suất cổ điển P(A) = n(A)/n(Ω).',
    'Hiểu: Tính xác suất của biến cố trong mô hình đồng khả năng (rút thẻ, chọn học sinh, viết số).',
    'Vận dụng: Tính xác suất các biến cố phối hợp điều kiện chia hết, số nguyên tố hoặc tổng điểm xúc xắc.',
  ].join('\n'),
  'bai-27': [
    'Biết: Nhận biết góc nội tiếp, liên hệ số đo góc nội tiếp bằng nửa số đo cung bị chắn và bằng nửa góc ở tâm.',
    'Hiểu: Tính số đo góc nội tiếp, góc ở tâm và chứng minh góc nội tiếp chắn nửa đường tròn bằng 90°.',
    'Vận dụng: Sử dụng các góc nội tiếp cùng chắn một cung để chứng minh hai tam giác đồng dạng hoặc đẳng thức đoạn thẳng.',
  ].join('\n'),
  'bai-28': [
    'Biết: Phân biệt tâm và bán kính đường tròn ngoại tiếp (giao 3 trung trực) và nội tiếp (giao 3 phân giác) tam giác.',
    'Hiểu: Tính bán kính R, r của tam giác vuông và tam giác đều cạnh a.',
    'Vận dụng: Xác định tâm và tính bán kính đường tròn ngoại tiếp trong bài toán hình học tổng hợp.',
  ].join('\n'),
  'bai-29': [
    'Biết: Nêu định nghĩa tứ giác nội tiếp và tính chất tổng hai góc đối bằng 180°.',
    'Hiểu: Tính các góc còn lại của tứ giác nội tiếp và chứng minh tứ giác nội tiếp qua hai góc đối bù nhau.',
    'Vận dụng: Chứng minh tứ giác nội tiếp (dấu hiệu góc 90°, góc kề cùng nhìn 1 cạnh) trong bài toán thi vào 10.',
  ].join('\n'),
  'bai-30': [
    'Biết: Nhận biết đa giác đều n cạnh, phép quay giữ nguyên đa giác đều và công thức góc trong.',
    'Hiểu: Tính số đo mỗi góc trong và góc quay của tam giác đều, hình vuông, ngũ giác, lục giác, bát giác đều.',
    'Vận dụng: Giải quyết bài toán lát nền, họa tiết hình học thực tế gắn với đa giác đều.',
  ].join('\n'),
  'bai-31': [
    'Biết: Nhận biết hình trụ, hình nón và viết công thức S_xq, S_tp, V của hình trụ và hình nón.',
    'Hiểu: Tính đường sinh l = √(r² + h²), diện tích xung quanh, diện tích toàn phần và thể tích.',
    'Vận dụng: Giải bài toán thực tiễn về hộp sữa, nón lá, bồn chứa nước hình trụ/hình nón.',
  ].join('\n'),
  'bai-32': [
    'Biết: Nhận biết mặt cầu, hình cầu tâm O bán kính R và công thức S = 4πR², V = (4/3)πR³.',
    'Hiểu: Tính diện tích mặt cầu, thể tích hình cầu khi biết bán kính R hoặc đường kính d.',
    'Vận dụng: Giải bài toán thực tiễn ghép khối trụ/nón/cầu hoặc đo mực nước dâng khi thả vật thể.',
  ].join('\n'),
};

export function buildDefaultTopicInfo(
  chapterId: string,
  lessonId?: string
): { topicLabel: string; specObjective: string; chapterTitle: string; lessonTitle?: string } {
  const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapterId);
  if (!chap) {
    return {
      topicLabel: chapterId,
      specObjective:
        'Biết: Nhận biết các khái niệm và công thức cơ bản.\nHiểu: Giải được bài tập thông hiểu chuẩn kiến thức.\nVận dụng: Giải quyết bài toán tổng hợp và thực tiễn.',
      chapterTitle: chapterId,
    };
  }
  const chapterTitle = chap.term === 'chuyende' ? chap.title : `Chương ${chap.number}: ${chap.title}`;
  if (lessonId && lessonId !== 'all') {
    const lesson = chap.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      const lessonTitle = `Bài ${lesson.number}: ${lesson.title}`;
      const structuredSpec = LESSON_SPEC_OBJECTIVES[lesson.id];
      return {
        topicLabel: `${chapterTitle} — ${lessonTitle}`,
        specObjective: structuredSpec || lesson.summary || chap.description,
        chapterTitle,
        lessonTitle,
      };
    }
  }

  const realLessons = chap.lessons.filter(
    (l) => !String(l.id).includes('cuoi-chuong') && !String(l.id).includes('on-tap')
  );
  const lessonTitles = realLessons.map((l) => l.title).slice(0, 4);
  const specObjective =
    lessonTitles.length > 0
      ? [
          `Biết: Nhận biết các khái niệm, định lí trọng tâm thuộc ${lessonTitles.join(', ')}.`,
          `Hiểu: Thực hiện tính toán, biến đổi và giải các dạng toán chuẩn trong ${chapterTitle}.`,
          `Vận dụng: Tổng hợp kiến thức chương giải quyết bài toán thực tiễn và bài toán chứa tham số.`,
        ].join('\n')
      : chap.description;

  return {
    topicLabel: chapterTitle,
    specObjective,
    chapterTitle,
  };
}

export function createMatrixRow(
  chapterId: string,
  lessonId = 'all',
  levels?: Partial<Record<Difficulty, Partial<MatrixCellCounts>>>,
  rowId?: string
): ExamMatrixRow {
  const info = buildDefaultTopicInfo(chapterId, lessonId);
  const fullLevels = createEmptyLevels();
  DIFFICULTIES.forEach((d) => {
    const incoming = levels?.[d];
    if (incoming) {
      QUESTION_TYPES.forEach((t) => {
        fullLevels[d][t] = Math.max(0, Math.round(Number(incoming[t]) || 0));
      });
    }
  });

  return {
    rowId: rowId || `row_${chapterId}_${lessonId}_${Math.random().toString(36).slice(2, 7)}`,
    chapterId,
    lessonId,
    topicLabel: info.topicLabel,
    specObjective: info.specObjective,
    levels: fullLevels,
  };
}

export interface ExamMatrixPresetTemplate {
  id: ExamMatrixPresetId;
  label: string;
  shortLabel: string;
  badge: string;
  levelMode: MatrixLevelMode;
  isAnGiang?: boolean;
  examTitle: string;
  durationMinutes: number;
  pointsPerType: Record<QuestionType, number>;
  buildRows: () => ExamMatrixRow[];
}

export const EXAM_MATRIX_PRESETS: ExamMatrixPresetTemplate[] = [
  {
    id: 'ag_final_1',
    label: 'Sở GD An Giang - Cuối HK1 (Chuẩn 3 mức độ)',
    shortLabel: 'Sở GD An Giang - Cuối HK1',
    badge: '3 mức độ · 12 TN + 3 Đ/S + 2 TLN + 3 TL',
    levelMode: '3_levels',
    isAnGiang: true,
    examTitle: 'ĐỀ ÔN TẬP CUỐI HỌC KÌ 1 KHỐI 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      // Chương 1: Phương trình và hệ hai PT bậc nhất hai ẩn
      createMatrixRow('chuong-1', 'bai-1', { NB: { mcq: 1 }, TH: { true_false: 1 } }, 'ag_f1_b1'),
      createMatrixRow('chuong-1', 'bai-2', { NB: { mcq: 1 }, TH: { short_answer: 1 } }, 'ag_f1_b2'),
      createMatrixRow('chuong-1', 'bai-3', { TH: { mcq: 1 }, VD: { essay: 1 } }, 'ag_f1_b3'),
      // Chương 2: Phương trình và BPT bậc nhất một ẩn
      createMatrixRow('chuong-2', 'bai-4', { NB: { mcq: 1 }, TH: { true_false: 1 } }, 'ag_f1_b4'),
      createMatrixRow('chuong-2', 'bai-5', { NB: { mcq: 1 } }, 'ag_f1_b5'),
      createMatrixRow('chuong-2', 'bai-6', { TH: { mcq: 1 } }, 'ag_f1_b6'),
      // Chương 3: Căn bậc hai và căn bậc ba
      createMatrixRow('chuong-3', 'bai-7', { NB: { mcq: 1 }, TH: { mcq: 1 } }, 'ag_f1_b7'),
      createMatrixRow('chuong-3', 'bai-8', { NB: { mcq: 1 } }, 'ag_f1_b8'),
      createMatrixRow('chuong-3', 'bai-9', { TH: { short_answer: 1 }, VD: { true_false: 1 } }, 'ag_f1_b9'),
      // Chương 4: Hệ thức lượng trong tam giác vuông
      createMatrixRow('chuong-4', 'bai-11', { NB: { mcq: 1 } }, 'ag_f1_b11'),
      createMatrixRow('chuong-4', 'bai-12', { TH: { mcq: 1 }, VD: { essay: 1 } }, 'ag_f1_b12'),
      // Chương 5: Đường tròn
      createMatrixRow('chuong-5', 'bai-13', { NB: { mcq: 1 } }, 'ag_f1_b13'),
      createMatrixRow('chuong-5', 'bai-16', { NB: { mcq: 1 }, VD: { essay: 1 } }, 'ag_f1_b16'),
    ],
  },
  {
    id: 'ag_midterm_1',
    label: 'Sở GD An Giang - Giữa HK1 (Chuẩn 3 mức độ)',
    shortLabel: 'Sở GD An Giang - Giữa HK1',
    badge: '3 mức độ · 12 TN + 3 Đ/S + 2 TLN + 3 TL',
    levelMode: '3_levels',
    isAnGiang: true,
    examTitle: 'ĐỀ KIỂM TRA GIỮA HỌC KÌ 1 KHỐI 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      // Chương 1: Phương trình và hệ hai PT bậc nhất hai ẩn
      createMatrixRow('chuong-1', 'bai-1', { NB: { mcq: 2 }, TH: { true_false: 1 } }, 'ag_m1_b1'),
      createMatrixRow('chuong-1', 'bai-2', { NB: { mcq: 1 }, TH: { mcq: 1, short_answer: 1 } }, 'ag_m1_b2'),
      createMatrixRow('chuong-1', 'bai-3', { TH: { mcq: 1 }, VD: { essay: 1 } }, 'ag_m1_b3'),
      // Chương 2: Phương trình và BPT bậc nhất một ẩn
      createMatrixRow('chuong-2', 'bai-4', { NB: { mcq: 1 }, TH: { mcq: 1, true_false: 1 } }, 'ag_m1_b4'),
      createMatrixRow('chuong-2', 'bai-5', { NB: { mcq: 1 } }, 'ag_m1_b5'),
      createMatrixRow('chuong-2', 'bai-6', { TH: { mcq: 1, short_answer: 1 }, VD: { essay: 1 } }, 'ag_m1_b6'),
      // Chương 3: Căn bậc hai và căn bậc ba
      createMatrixRow('chuong-3', 'bai-7', { NB: { mcq: 1 } }, 'ag_m1_b7'),
      createMatrixRow('chuong-3', 'bai-8', { NB: { mcq: 1 } }, 'ag_m1_b8'),
      createMatrixRow('chuong-3', 'bai-9', { TH: { mcq: 1 }, VD: { true_false: 1, essay: 1 } }, 'ag_m1_b9'),
    ],
  },
  {
    id: 'midterm_1',
    label: 'Kiểm tra Giữa kì I (Chuẩn Bộ GD&ĐT)',
    shortLabel: 'Bộ GD - Giữa kì I',
    badge: '4 mức độ · Ch. I–III · 10đ',
    levelMode: '4_levels',
    examTitle: 'Đề kiểm tra Giữa Học kì I môn Toán 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      createMatrixRow(
        'chuong-1',
        'all',
        {
          NB: { mcq: 3 },
          TH: { mcq: 1, true_false: 1, short_answer: 1 },
          VD: { short_answer: 1, essay: 1 },
        },
        'preset_m1_c1'
      ),
      createMatrixRow(
        'chuong-2',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1, short_answer: 1 },
          VD: { essay: 1 },
        },
        'preset_m1_c2'
      ),
      createMatrixRow(
        'chuong-3',
        'all',
        {
          NB: { mcq: 3 },
          TH: { mcq: 2, short_answer: 1 },
          VD: { true_false: 1 },
          VDC: { essay: 1 },
        },
        'preset_m1_c3'
      ),
    ],
  },
  {
    id: 'final_1',
    label: 'Kiểm tra Cuối kì I (Chuẩn Bộ GD&ĐT)',
    shortLabel: 'Bộ GD - Cuối kì I',
    badge: '4 mức độ · Ch. I–V · 10đ',
    levelMode: '4_levels',
    examTitle: 'Đề kiểm tra Cuối Học kì I môn Toán 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      createMatrixRow(
        'chuong-1',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1, true_false: 1 },
        },
        'preset_f1_c1'
      ),
      createMatrixRow(
        'chuong-2',
        'all',
        {
          NB: { mcq: 2 },
          TH: { short_answer: 1 },
        },
        'preset_f1_c2'
      ),
      createMatrixRow(
        'chuong-3',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1 },
          VDC: { essay: 1 },
        },
        'preset_f1_c3'
      ),
      createMatrixRow(
        'chuong-4',
        'all',
        {
          NB: { mcq: 1 },
          TH: { mcq: 1, true_false: 1 },
          VD: { essay: 1 },
        },
        'preset_f1_c4'
      ),
      createMatrixRow(
        'chuong-5',
        'all',
        {
          NB: { mcq: 1 },
          TH: { mcq: 1, short_answer: 1 },
          VD: { true_false: 1, essay: 1 },
        },
        'preset_f1_c5'
      ),
    ],
  },
  {
    id: 'midterm_2',
    label: 'Kiểm tra Giữa kì II (Chuẩn Bộ GD&ĐT)',
    shortLabel: 'Bộ GD - Giữa kì II',
    badge: '4 mức độ · Ch. VI–VII · 10đ',
    levelMode: '4_levels',
    examTitle: 'Đề kiểm tra Giữa Học kì II môn Toán 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      createMatrixRow(
        'chuong-6',
        'all',
        {
          NB: { mcq: 4 },
          TH: { mcq: 3, true_false: 1, short_answer: 1 },
          VD: { short_answer: 1, essay: 1 },
          VDC: { essay: 1 },
        },
        'preset_m2_c6'
      ),
      createMatrixRow(
        'chuong-7',
        'all',
        {
          NB: { mcq: 3 },
          TH: { mcq: 2, true_false: 1, short_answer: 2 },
          VD: { essay: 1 },
        },
        'preset_m2_c7'
      ),
    ],
  },
  {
    id: 'final_2',
    label: 'Kiểm tra Cuối kì II (Chuẩn Bộ GD&ĐT)',
    shortLabel: 'Bộ GD - Cuối kì II',
    badge: '4 mức độ · Ch. VI–X · 10đ',
    levelMode: '4_levels',
    examTitle: 'Đề kiểm tra Cuối Học kì II môn Toán 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      createMatrixRow(
        'chuong-6',
        'all',
        {
          NB: { mcq: 2 },
          TH: { true_false: 1 },
          VDC: { essay: 1 },
        },
        'preset_f2_c6'
      ),
      createMatrixRow(
        'chuong-7',
        'all',
        {
          NB: { mcq: 2 },
          TH: { short_answer: 1 },
        },
        'preset_f2_c7'
      ),
      createMatrixRow(
        'chuong-8',
        'all',
        {
          NB: { mcq: 1 },
          TH: { mcq: 1, true_false: 1 },
        },
        'preset_f2_c8'
      ),
      createMatrixRow(
        'chuong-9',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1 },
          VD: { true_false: 1, essay: 1 },
        },
        'preset_f2_c9'
      ),
      createMatrixRow(
        'chuong-10',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1 },
          VD: { short_answer: 1, essay: 1 },
        },
        'preset_f2_c10'
      ),
    ],
  },
  {
    id: 'custom',
    label: 'Tự thiết kế ma trận tự do',
    shortLabel: 'Tự thiết kế tự do',
    badge: '4 mức độ · Tùy biến linh hoạt',
    levelMode: '4_levels',
    examTitle: 'Đề kiểm tra theo Ma trận tự thiết kế môn Toán 9',
    durationMinutes: 45,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 1.0 },
    buildRows: () => [
      createMatrixRow(
        'chuong-1',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1, true_false: 1 },
          VD: { short_answer: 1 },
        },
        'preset_custom_1'
      ),
      createMatrixRow(
        'chuong-2',
        'all',
        {
          NB: { mcq: 2 },
          TH: { mcq: 1, true_false: 1 },
          VD: { essay: 1 },
        },
        'preset_custom_2'
      ),
    ],
  },
];

export interface MatrixSummaryStats {
  totalQuestions: number;
  totalPoints: number;
  byPart: Record<QuestionType, { count: number; points: number }>;
  byDifficulty: Record<
    Difficulty,
    { count: number; points: number; countPct: number; pointsPct: number }
  >;
  byRow: Record<
    string,
    {
      totalCount: number;
      totalPoints: number;
      pointsPct: number;
      byDifficultyCount: Record<Difficulty, number>;
      byDifficultyPoints: Record<Difficulty, number>;
    }
  >;
}

export function computeMatrixSummary(
  rows: ExamMatrixRow[],
  pointsPerType: Record<QuestionType, number>,
  levelMode: MatrixLevelMode = '4_levels'
): MatrixSummaryStats {
  const byPart: Record<QuestionType, { count: number; points: number }> = {
    mcq: { count: 0, points: 0 },
    true_false: { count: 0, points: 0 },
    short_answer: { count: 0, points: 0 },
    essay: { count: 0, points: 0 },
  };
  const byDiffRaw: Record<Difficulty, { count: number; points: number }> = {
    NB: { count: 0, points: 0 },
    TH: { count: 0, points: 0 },
    VD: { count: 0, points: 0 },
    VDC: { count: 0, points: 0 },
  };
  const byRow: MatrixSummaryStats['byRow'] = {};

  let totalQuestions = 0;
  let totalPoints = 0;

  for (const row of rows) {
    let rowCount = 0;
    let rowPts = 0;
    const byDifficultyCount: Record<Difficulty, number> = { NB: 0, TH: 0, VD: 0, VDC: 0 };
    const byDifficultyPoints: Record<Difficulty, number> = { NB: 0, TH: 0, VD: 0, VDC: 0 };

    for (const diff of DIFFICULTIES) {
      const targetDiff: Difficulty = levelMode === '3_levels' && diff === 'VDC' ? 'VD' : diff;
      const cell = row.levels[diff];
      for (const type of QUESTION_TYPES) {
        const cnt = Math.max(0, Math.round(Number(cell?.[type]) || 0));
        const pts = cnt * (Number(pointsPerType[type]) || 0);
        rowCount += cnt;
        rowPts += pts;
        byDifficultyCount[targetDiff] += cnt;
        byDifficultyPoints[targetDiff] += pts;
        byPart[type].count += cnt;
        byPart[type].points += pts;
        byDiffRaw[targetDiff].count += cnt;
        byDiffRaw[targetDiff].points += pts;
        totalQuestions += cnt;
        totalPoints += pts;
      }
    }

    byRow[row.rowId] = {
      totalCount: rowCount,
      totalPoints: Number(rowPts.toFixed(2)),
      pointsPct: 0,
      byDifficultyCount,
      byDifficultyPoints,
    };
  }

  QUESTION_TYPES.forEach((t) => {
    byPart[t].points = Number(byPart[t].points.toFixed(2));
  });

  totalPoints = Number(totalPoints.toFixed(2));

  Object.keys(byRow).forEach((rowId) => {
    byRow[rowId].pointsPct =
      totalPoints > 0 ? Number(((byRow[rowId].totalPoints / totalPoints) * 100).toFixed(1)) : 0;
  });

  const byDifficulty = {} as MatrixSummaryStats['byDifficulty'];
  DIFFICULTIES.forEach((d) => {
    const cnt = byDiffRaw[d].count;
    const pts = Number(byDiffRaw[d].points.toFixed(2));
    byDifficulty[d] = {
      count: cnt,
      points: pts,
      countPct: totalQuestions > 0 ? Number(((cnt / totalQuestions) * 100).toFixed(1)) : 0,
      pointsPct: totalPoints > 0 ? Number(((pts / totalPoints) * 100).toFixed(1)) : 0,
    };
  });

  return {
    totalQuestions,
    totalPoints,
    byPart,
    byDifficulty,
    byRow,
  };
}

/**
 * Checks whether a question is balanced 2 Đúng – 2 Sai for True/False prioritization.
 */
function isBalancedTrueFalse(q: Question): boolean {
  if (q.type !== 'true_false' || !q.tfStatements || q.tfStatements.length < 4) return false;
  const trueCount = q.tfStatements.filter((s) => s.isCorrect).length;
  return trueCount === 2 || (q.tfStatements.length > 4 && trueCount >= 2 && q.tfStatements.length - trueCount >= 2);
}

export interface MatrixPoolItem {
  question: Question;
  /** Optional explicit slot target when picked manually or generated specifically for a row */
  assignedRowId?: string;
}

function doesQuestionMatchSlot(
  item: MatrixPoolItem,
  row: ExamMatrixRow,
  diff: Difficulty,
  type: QuestionType,
  levelMode: MatrixLevelMode = '4_levels'
): boolean {
  const q = item.question;
  if (q.type !== type) return false;
  const diffMatches =
    levelMode === '3_levels' && diff === 'VD'
      ? q.difficulty === 'VD' || q.difficulty === 'VDC'
      : q.difficulty === diff;
  if (!diffMatches) return false;
  if (item.assignedRowId) {
    return item.assignedRowId === row.rowId;
  }
  if (q.chapterId !== row.chapterId) return false;
  if (row.lessonId && row.lessonId !== 'all') {
    return q.lessonId === row.lessonId;
  }
  return true;
}

export interface MatrixAvailabilityReport {
  /** key = `${rowId}|${diff}|${type}` */
  cellStatus: Record<string, { requested: number; available: number; missing: number }>;
  shortages: MatrixShortageItem[];
  totalMissing: number;
}

/**
 * Allocates available questions across matrix rows greedily (row-assigned & lesson-specific rows first,
 * then chapter-level rows) without reusing the same question twice, so availability warnings match the real draw.
 */
export function evaluateMatrixAvailability(
  rows: ExamMatrixRow[],
  bank: Question[],
  extraItems: MatrixPoolItem[] = [],
  levelMode: MatrixLevelMode = '4_levels'
): MatrixAvailabilityReport {
  const effectiveRows = normalizeRowsForLevelMode(rows, levelMode);
  const activeDiffs = getActiveDifficulties(levelMode);

  const combinedPool: MatrixPoolItem[] = [
    ...extraItems,
    ...bank.map((q) => ({ question: q })),
  ];

  // Deduplicate by question ID keeping explicit assignedRowId items first
  const deduped: MatrixPoolItem[] = [];
  const seenIds = new Set<string>();
  for (const item of combinedPool) {
    if (!seenIds.has(item.question.id)) {
      seenIds.add(item.question.id);
      deduped.push(item);
    }
  }

  // Process lesson-specific rows before chapter-wide rows so chapter-wide rows don't steal lesson matches
  const orderedRows = [...effectiveRows].sort((a, b) => {
    const aSpec = a.lessonId && a.lessonId !== 'all' ? 0 : 1;
    const bSpec = b.lessonId && b.lessonId !== 'all' ? 0 : 1;
    return aSpec - bSpec;
  });

  const usedIds = new Set<string>();
  const cellStatus: Record<string, { requested: number; available: number; missing: number }> = {};
  const shortages: MatrixShortageItem[] = [];
  let totalMissing = 0;

  for (const row of orderedRows) {
    const meta = buildDefaultTopicInfo(row.chapterId, row.lessonId);
    for (const diff of activeDiffs) {
      for (const type of QUESTION_TYPES) {
        const requested = Math.max(0, Math.round(Number(row.levels[diff]?.[type]) || 0));
        const key = `${row.rowId}|${diff}|${type}`;

        if (requested === 0) {
          cellStatus[key] = { requested: 0, available: 0, missing: 0 };
          continue;
        }

        // First match explicitly assigned items for this row, then general matching items not yet used
        const matching = deduped.filter(
          (item) =>
            !usedIds.has(item.question.id) &&
            doesQuestionMatchSlot(item, row, diff, type, levelMode)
        );
        const takeCount = Math.min(requested, matching.length);
        for (let i = 0; i < takeCount; i++) {
          usedIds.add(matching[i].question.id);
        }

        const missing = Math.max(0, requested - takeCount);
        cellStatus[key] = { requested, available: matching.length, missing };

        if (missing > 0) {
          totalMissing += missing;
          shortages.push({
            rowId: row.rowId,
            chapterId: row.chapterId,
            chapterTitle: meta.chapterTitle,
            lessonId: row.lessonId && row.lessonId !== 'all' ? row.lessonId : undefined,
            lessonTitle: meta.lessonTitle,
            topicLabel: row.topicLabel || meta.topicLabel,
            difficulty: diff,
            type,
            requested,
            available: matching.length,
            missing,
          });
        }
      }
    }
  }

  // Keep shortages in user's original row order
  const rowOrderMap = new Map(rows.map((r, i) => [r.rowId, i]));
  shortages.sort((a, b) => (rowOrderMap.get(a.rowId) ?? 0) - (rowOrderMap.get(b.rowId) ?? 0));

  return { cellStatus, shortages, totalMissing };
}

function prepareQuestionVariant(
  q: Question,
  rng: () => number,
  shuffleOptions: boolean
): Question {
  const optionLabels = ['A', 'B', 'C', 'D'];
  if (shuffleOptions && q.type === 'mcq' && q.options && q.options.length > 1) {
    const entries = q.options.map((raw, idx) => ({
      body: raw.replace(/^[A-D][.):]\s*/i, '').trim(),
      isCorrect: idx === q.correctOptionIndex,
    }));
    const shuffledEntries = shuffleArray(entries, rng);
    return {
      ...q,
      options: shuffledEntries.map(
        (entry, idx) => `${optionLabels[idx] || String.fromCharCode(65 + idx)}. ${entry.body}`
      ),
      correctOptionIndex: Math.max(
        0,
        shuffledEntries.findIndex((entry) => entry.isCorrect)
      ),
    };
  }

  if (q.type === 'true_false' && q.tfStatements && q.tfStatements.length > 1) {
    let statements = [...q.tfStatements];
    if (statements.length > 4) {
      const trues = shuffleArray(statements.filter((s) => s.isCorrect), rng);
      const falses = shuffleArray(statements.filter((s) => !s.isCorrect), rng);
      statements =
        trues.length >= 2 && falses.length >= 2
          ? [...trues.slice(0, 2), ...falses.slice(0, 2)]
          : shuffleArray(statements, rng).slice(0, 4);
    }
    if (shuffleOptions) {
      statements = shuffleArray(statements, rng);
    }
    return { ...q, tfStatements: statements };
  }

  return q;
}

export interface MatrixDrawResult {
  questions: Question[];
  assignments: MatrixQuestionAssignment[];
  shortages: MatrixShortageItem[];
}

/**
 * Draws an exact exam paper strictly honoring every (row, difficulty, type) cell in the 2D Matrix,
 * returning ordered questions (Phần I -> II -> III -> IV) and question-number mappings for the Specification Table.
 */
export function drawQuestionsFromMatrix(params: {
  rows: ExamMatrixRow[];
  bank: Question[];
  extraItems?: MatrixPoolItem[];
  examCode: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  levelMode?: MatrixLevelMode;
}): MatrixDrawResult {
  const {
    rows,
    bank,
    extraItems = [],
    examCode,
    shuffleQuestions,
    shuffleOptions,
    levelMode = '4_levels',
  } = params;
  const rng = seededRandom(`${examCode || '101'}_matrix`);
  const effectiveRows = normalizeRowsForLevelMode(rows, levelMode);
  const activeDiffs = getActiveDifficulties(levelMode);

  const combinedPool: MatrixPoolItem[] = [
    ...extraItems,
    ...bank.map((q) => ({ question: q })),
  ];
  const deduped: MatrixPoolItem[] = [];
  const seenIds = new Set<string>();
  for (const item of combinedPool) {
    if (!seenIds.has(item.question.id)) {
      seenIds.add(item.question.id);
      deduped.push(item);
    }
  }

  // Sort lesson-specific rows before chapter-wide rows during drawing so lesson slots get priority
  const orderedRows = [...effectiveRows].sort((a, b) => {
    const aSpec = a.lessonId && a.lessonId !== 'all' ? 0 : 1;
    const bSpec = b.lessonId && b.lessonId !== 'all' ? 0 : 1;
    return aSpec - bSpec;
  });

  const usedIds = new Set<string>();
  const shortages: MatrixShortageItem[] = [];
  const drawnSlots: Array<{
    row: ExamMatrixRow;
    diff: Difficulty;
    type: QuestionType;
    question: Question;
  }> = [];

  for (const row of orderedRows) {
    const meta = buildDefaultTopicInfo(row.chapterId, row.lessonId);
    for (const diff of activeDiffs) {
      for (const type of QUESTION_TYPES) {
        const requested = Math.max(0, Math.round(Number(row.levels[diff]?.[type]) || 0));
        if (requested === 0) continue;

        const explicitPool = deduped.filter(
          (item) =>
            !usedIds.has(item.question.id) &&
            item.assignedRowId === row.rowId &&
            doesQuestionMatchSlot(item, row, diff, type, levelMode)
        );
        const generalPool = deduped.filter(
          (item) =>
            !usedIds.has(item.question.id) &&
            !item.assignedRowId &&
            doesQuestionMatchSlot(item, row, diff, type, levelMode)
        );

        const sortTypePool = (items: MatrixPoolItem[]) => {
          if (type !== 'true_false') return shuffleArray(items, rng);
          const balanced = shuffleArray(
            items.filter((x) => isBalancedTrueFalse(x.question)),
            rng
          );
          const others = shuffleArray(
            items.filter((x) => !isBalancedTrueFalse(x.question)),
            rng
          );
          return [...balanced, ...others];
        };

        const candidates = [...sortTypePool(explicitPool), ...sortTypePool(generalPool)];
        const picked = candidates.slice(0, requested);
        picked.forEach((item) => {
          usedIds.add(item.question.id);
          drawnSlots.push({
            row,
            diff,
            type,
            question: prepareQuestionVariant(item.question, rng, shuffleOptions),
          });
        });

        if (picked.length < requested) {
          shortages.push({
            rowId: row.rowId,
            chapterId: row.chapterId,
            chapterTitle: meta.chapterTitle,
            lessonId: row.lessonId && row.lessonId !== 'all' ? row.lessonId : undefined,
            lessonTitle: meta.lessonTitle,
            topicLabel: row.topicLabel || meta.topicLabel,
            difficulty: diff,
            type,
            requested,
            available: picked.length,
            missing: requested - picked.length,
          });
        }
      }
    }
  }

  // Group strictly in MoET 4-part order (Phần I -> II -> III -> IV)
  const finalQuestions: Question[] = [];
  const assignments: MatrixQuestionAssignment[] = [];

  for (const type of QUESTION_TYPES) {
    let partItems = drawnSlots.filter((s) => s.type === type);
    if (shuffleQuestions) {
      partItems = shuffleArray(partItems, rng);
    }
    partItems.forEach((slot, idx) => {
      finalQuestions.push(slot.question);
      assignments.push({
        rowId: slot.row.rowId,
        topicLabel: slot.row.topicLabel,
        chapterId: slot.row.chapterId,
        lessonId: slot.row.lessonId,
        difficulty: slot.diff,
        type: slot.type,
        questionId: slot.question.id,
        questionNumberInPart: idx + 1,
      });
    });
  }

  const rowOrderMap = new Map(rows.map((r, i) => [r.rowId, i]));
  shortages.sort((a, b) => (rowOrderMap.get(a.rowId) ?? 0) - (rowOrderMap.get(b.rowId) ?? 0));

  return { questions: finalQuestions, assignments, shortages };
}

/**
 * Organizes manually picked/composed questions into MoET 4-part order (Phần I -> II -> III -> IV)
 * and derives matching ExamMatrixRow summaries and MatrixQuestionAssignment entries so full previews,
 * exports (PDF/Word), templates, and online exam rooms work seamlessly.
 */
export function buildManualExamDrawResult(params: {
  questions: Question[];
  examCode: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  levelMode?: MatrixLevelMode;
}): {
  questions: Question[];
  rows: ExamMatrixRow[];
  assignments: MatrixQuestionAssignment[];
} {
  const {
    questions,
    examCode,
    shuffleQuestions,
    shuffleOptions,
    levelMode = '4_levels',
  } = params;
  const rng = seededRandom(`${examCode || '101'}_manual`);

  const deduped: Question[] = [];
  const seen = new Set<string>();
  for (const q of questions) {
    if (!q || !q.id || seen.has(q.id)) continue;
    seen.add(q.id);
    deduped.push(q);
  }

  // Group into derived rows by (chapterId + lessonId)
  const rowMap = new Map<string, ExamMatrixRow>();
  const rows: ExamMatrixRow[] = [];
  const questionRowMap = new Map<string, { row: ExamMatrixRow; effectiveDiff: Difficulty }>();

  for (const q of deduped) {
    const chapId = q.chapterId || 'de-cuong';
    const lesId = q.lessonId || 'all';
    const key = `${chapId}::${lesId}`;
    let row = rowMap.get(key);
    if (!row) {
      row = createMatrixRow(chapId, lesId, undefined, `manual_row_${rows.length + 1}`);
      const knownChap = TOAN_9_CHAPTERS.some((c) => c.id === chapId);
      if (!knownChap && q.chapterTitle) {
        row.topicLabel = q.chapterTitle;
      }
      rowMap.set(key, row);
      rows.push(row);
    }

    const effectiveDiff: Difficulty =
      levelMode === '3_levels' && q.difficulty === 'VDC' ? 'VD' : q.difficulty;
    row.levels[effectiveDiff][q.type] = (row.levels[effectiveDiff][q.type] || 0) + 1;
    questionRowMap.set(q.id, { row, effectiveDiff });
  }

  const finalQuestions: Question[] = [];
  const assignments: MatrixQuestionAssignment[] = [];

  for (const type of QUESTION_TYPES) {
    let partList = deduped.filter((q) => q.type === type);
    if (shuffleQuestions) {
      partList = shuffleArray(partList, rng);
    }
    partList.forEach((origQ, idx) => {
      const prepared = prepareQuestionVariant(origQ, rng, shuffleOptions);
      const mapped = questionRowMap.get(origQ.id);
      finalQuestions.push(prepared);
      if (mapped) {
        assignments.push({
          rowId: mapped.row.rowId,
          topicLabel: mapped.row.topicLabel,
          chapterId: mapped.row.chapterId,
          lessonId: mapped.row.lessonId,
          difficulty: mapped.effectiveDiff,
          type: origQ.type,
          questionId: prepared.id,
          questionNumberInPart: idx + 1,
        });
      }
    });
  }

  return { questions: finalQuestions, rows, assignments };
}

export function buildMatrixExamConfig(params: {
  title: string;
  examCode: string;
  durationMinutes: number;
  maxViolations: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  pointsPerType: Record<QuestionType, number>;
  questions: Question[];
  presetLabel: string;
  headerAgencyLine?: string;
  schoolYear?: string;
  isAnGiangFormat?: boolean;
  teacherBranding?: ExamConfig['teacherBranding'];
}): ExamConfig {
  const mcqCount = params.questions.filter((q) => q.type === 'mcq').length;
  const tfCount = params.questions.filter((q) => q.type === 'true_false').length;
  const shortCount = params.questions.filter((q) => q.type === 'short_answer').length;
  const essayCount = params.questions.filter((q) => q.type === 'essay').length;

  return {
    title: params.title.trim() || 'Đề kiểm tra theo Ma trận chuẩn Bộ GD&ĐT',
    chapterFilter: 'matrix',
    lessonFilter: 'all',
    lessonTitle: `Ma trận: ${params.presetLabel}`,
    mcqCount,
    mcqPoints: params.pointsPerType.mcq,
    tfCount,
    tfPoints: params.pointsPerType.true_false,
    shortCount,
    shortPoints: params.pointsPerType.short_answer,
    essayCount,
    essayPoints: params.pointsPerType.essay,
    durationMinutes: params.durationMinutes,
    examCode: params.examCode.trim() || '101',
    maxViolations: params.maxViolations,
    shuffleQuestions: params.shuffleQuestions,
    shuffleOptions: params.shuffleOptions,
    headerAgencyLine: params.headerAgencyLine?.trim() || undefined,
    schoolYear: params.schoolYear?.trim() || undefined,
    isAnGiangFormat: params.isAnGiangFormat,
    teacherBranding: params.teacherBranding,
    customQuestions: params.questions,
  };
}

export async function requestAiMatrixShortageFill(
  shortages: MatrixShortageItem[]
): Promise<{ items: MatrixPoolItem[]; model?: string }> {
  if (!shortages || shortages.length === 0) {
    return { items: [] };
  }

  // Split shortages into batches of max 15 questions / max 10 slots per request
  const batches: Array<
    Array<{
      slotKey: string;
      rowId: string;
      chapterId: string;
      chapterTitle: string;
      lessonId?: string;
      lessonTitle?: string;
      difficulty: Difficulty;
      type: QuestionType;
      count: number;
    }>
  > = [];

  let currentBatch: (typeof batches)[number] = [];
  let currentCount = 0;

  for (const s of shortages) {
    let remaining = Math.max(0, s.missing);
    while (remaining > 0) {
      const take = Math.min(remaining, 5, Math.max(1, 15 - currentCount));
      if (currentCount + take > 15 || currentBatch.length >= 10) {
        batches.push(currentBatch);
        currentBatch = [];
        currentCount = 0;
      }
      const chunkCount = Math.min(remaining, 5, 15 - currentCount);
      currentBatch.push({
        slotKey: `${s.rowId}|${s.difficulty}|${s.type}`,
        rowId: s.rowId,
        chapterId: s.chapterId,
        chapterTitle: s.chapterTitle,
        lessonId: s.lessonId,
        lessonTitle: s.lessonTitle,
        difficulty: s.difficulty,
        type: s.type,
        count: chunkCount,
      });
      currentCount += chunkCount;
      remaining -= chunkCount;
    }
  }
  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  const collected: MatrixPoolItem[] = [];
  let lastModel: string | undefined;

  for (const batch of batches) {
    const response = await fetch('/api/teacher/generate-matrix-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slots: batch }),
    });

    const data = (await response.json().catch(() => ({}))) as {
      items?: Array<{ rowId: string; slotKey: string; question: Question }>;
      model?: string;
      error?: string;
    };

    if (!response.ok) {
      throw new Error(
        normalizeClientAiErrorMessage(
          data.error,
          response.status,
          'Hệ thống AI đang bận, vui lòng đợi vài giây rồi bấm Bù câu bằng AI lại nhé!'
        )
      );
    }

    if (data.model) lastModel = data.model;
    if (Array.isArray(data.items)) {
      data.items.forEach((entry) => {
        if (entry?.question && entry.question.prompt) {
          collected.push({
            question: entry.question,
            assignedRowId: entry.rowId || undefined,
          });
        }
      });
    }
  }

  return { items: collected, model: lastModel };
}

export interface AnGiangUnitSpecRow {
  rowId: string;
  chapterId: string;
  chapterTitle: string;
  unitTitle: string;
  specObjective: string;
  /** counts[type][level] for levels NB (Biết), TH (Hiểu), VD (Vận dụng) */
  counts: Record<QuestionType, Record<'NB' | 'TH' | 'VD', number>>;
  /** question assignment labels per cell, e.g. "C1" if needed */
  questionRefs: Record<QuestionType, Record<'NB' | 'TH' | 'VD', string[]>>;
}

export interface AnGiangChapterGroupRow {
  orderIndex: number;
  chapterId: string;
  chapterTitle: string;
  counts: Record<QuestionType, Record<'NB' | 'TH' | 'VD', number>>;
  totalByLevel: Record<'NB' | 'TH' | 'VD', number>;
  chapterPoints: number;
  chapterPointsPct: number;
  units: AnGiangUnitSpecRow[];
}

export interface AnGiangMatrixReportData {
  chapterGroups: AnGiangChapterGroupRow[];
  totalCountByTypeLevel: Record<QuestionType, Record<'NB' | 'TH' | 'VD', number>>;
  totalPointsByTypeLevel: Record<QuestionType, Record<'NB' | 'TH' | 'VD', number>>;
  totalCountByLevel: Record<'NB' | 'TH' | 'VD', number>;
  totalPointsByLevel: Record<'NB' | 'TH' | 'VD', number>;
  totalQuestions: number;
  totalPoints: number;
  partPointsPct: Record<QuestionType, number>;
  levelPointsPct: Record<'NB' | 'TH' | 'VD', number>;
}

const LEVELS_3: Array<'NB' | 'TH' | 'VD'> = ['NB', 'TH', 'VD'];

function createEmpty3LevelCounts(): Record<QuestionType, Record<'NB' | 'TH' | 'VD', number>> {
  return {
    mcq: { NB: 0, TH: 0, VD: 0 },
    true_false: { NB: 0, TH: 0, VD: 0 },
    short_answer: { NB: 0, TH: 0, VD: 0 },
    essay: { NB: 0, TH: 0, VD: 0 },
  };
}

export function buildAnGiangMatrixReportData(
  rows: ExamMatrixRow[],
  pointsPerType: Record<QuestionType, number>,
  assignments: MatrixQuestionAssignment[] = []
): AnGiangMatrixReportData {
  const normalized = normalizeRowsForLevelMode(rows, '3_levels');
  const groupsMap = new Map<string, AnGiangChapterGroupRow>();
  const orderedGroups: AnGiangChapterGroupRow[] = [];

  let grandPoints = 0;
  let grandQuestions = 0;
  const totalCountByTypeLevel = createEmpty3LevelCounts();
  const totalPointsByTypeLevel = createEmpty3LevelCounts();
  const totalCountByLevel: Record<'NB' | 'TH' | 'VD', number> = { NB: 0, TH: 0, VD: 0 };
  const totalPointsByLevel: Record<'NB' | 'TH' | 'VD', number> = { NB: 0, TH: 0, VD: 0 };

  for (const row of normalized) {
    const chapObj = TOAN_9_CHAPTERS.find((c) => c.id === row.chapterId);
    const cleanChapterTitle = chapObj ? chapObj.title : buildDefaultTopicInfo(row.chapterId).chapterTitle;
    const lessonObj =
      row.lessonId && row.lessonId !== 'all'
        ? chapObj?.lessons.find((l) => l.id === row.lessonId)
        : undefined;
    const unitTitle = lessonObj
      ? String(lessonObj.number).match(/^\d+$/)
        ? `${lessonObj.number}. ${lessonObj.title}`
        : lessonObj.title
      : cleanChapterTitle;

    let group = groupsMap.get(row.chapterId);
    if (!group) {
      group = {
        orderIndex: orderedGroups.length + 1,
        chapterId: row.chapterId,
        chapterTitle: cleanChapterTitle,
        counts: createEmpty3LevelCounts(),
        totalByLevel: { NB: 0, TH: 0, VD: 0 },
        chapterPoints: 0,
        chapterPointsPct: 0,
        units: [],
      };
      groupsMap.set(row.chapterId, group);
      orderedGroups.push(group);
    }

    const unitCounts = createEmpty3LevelCounts();
    const questionRefs: AnGiangUnitSpecRow['questionRefs'] = {
      mcq: { NB: [], TH: [], VD: [] },
      true_false: { NB: [], TH: [], VD: [] },
      short_answer: { NB: [], TH: [], VD: [] },
      essay: { NB: [], TH: [], VD: [] },
    };

    for (const type of QUESTION_TYPES) {
      const unitPts = Number(pointsPerType[type]) || 0;
      for (const lvl of LEVELS_3) {
        const cnt = Math.max(0, Math.round(Number(row.levels[lvl]?.[type]) || 0));
        const pts = cnt * unitPts;
        unitCounts[type][lvl] = cnt;
        group.counts[type][lvl] += cnt;
        group.totalByLevel[lvl] += cnt;
        group.chapterPoints += pts;

        totalCountByTypeLevel[type][lvl] += cnt;
        totalPointsByTypeLevel[type][lvl] = Number((totalPointsByTypeLevel[type][lvl] + pts).toFixed(2));
        totalCountByLevel[lvl] += cnt;
        totalPointsByLevel[lvl] = Number((totalPointsByLevel[lvl] + pts).toFixed(2));
        grandQuestions += cnt;
        grandPoints += pts;
      }
    }

    assignments
      .filter((a) => a.rowId === row.rowId)
      .forEach((a) => {
        const mappedLvl: 'NB' | 'TH' | 'VD' =
          a.difficulty === 'NB' ? 'NB' : a.difficulty === 'TH' ? 'TH' : 'VD';
        questionRefs[a.type][mappedLvl].push(`C${a.questionNumberInPart}`);
      });

    group.units.push({
      rowId: row.rowId,
      chapterId: row.chapterId,
      chapterTitle: cleanChapterTitle,
      unitTitle,
      specObjective:
        row.specObjective?.trim() ||
        buildDefaultTopicInfo(row.chapterId, row.lessonId).specObjective,
      counts: unitCounts,
      questionRefs,
    });
  }

  grandPoints = Number(grandPoints.toFixed(2));

  for (const g of orderedGroups) {
    g.chapterPoints = Number(g.chapterPoints.toFixed(2));
    g.chapterPointsPct = grandPoints > 0 ? Math.round((g.chapterPoints / grandPoints) * 100) : 0;
  }

  const partPointsPct: Record<QuestionType, number> = {
    mcq: 0,
    true_false: 0,
    short_answer: 0,
    essay: 0,
  };
  for (const type of QUESTION_TYPES) {
    const pPts = LEVELS_3.reduce((s, l) => s + totalPointsByTypeLevel[type][l], 0);
    partPointsPct[type] = grandPoints > 0 ? Math.round((pPts / grandPoints) * 100) : 0;
  }

  const levelPointsPct: Record<'NB' | 'TH' | 'VD', number> = {
    NB: grandPoints > 0 ? Math.round((totalPointsByLevel.NB / grandPoints) * 100) : 0,
    TH: grandPoints > 0 ? Math.round((totalPointsByLevel.TH / grandPoints) * 100) : 0,
    VD: grandPoints > 0 ? Math.round((totalPointsByLevel.VD / grandPoints) * 100) : 0,
  };

  return {
    chapterGroups: orderedGroups,
    totalCountByTypeLevel,
    totalPointsByTypeLevel,
    totalCountByLevel,
    totalPointsByLevel,
    totalQuestions: grandQuestions,
    totalPoints: grandPoints,
    partPointsPct,
    levelPointsPct,
  };
}


