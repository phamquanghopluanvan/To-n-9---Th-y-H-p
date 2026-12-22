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
  MatrixTfCountMode,
  Question,
  QuestionType,
} from '../types/math';
import { seededRandom, shuffleArray } from './storageService';
import { normalizeClientAiErrorMessage } from '../utils/aiError';
import { formatChapterDisplayTitle, formatLessonDisplayTitle } from '../utils/lessonFormat';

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
  'luyen-tap-chung-1-1': [
    'Biết: Nhắc lại điều kiện cặp số là nghiệm và hai phương pháp thế, cộng đại số.',
    'Hiểu: Giải thành thạo phương trình bậc nhất hai ẩn và hệ hai phương trình bậc nhất hai ẩn.',
    'Vận dụng: Biện luận tham số m và giải hệ quy về bậc nhất hai ẩn bằng đặt ẩn phụ.',
  ].join('\n'),
  'bai-cuoi-chuong-1': [
    'Biết: Hệ thống hóa kiến thức phương trình và hệ hai phương trình bậc nhất hai ẩn.',
    'Hiểu: Giải hệ phương trình và thiết lập hệ từ bài toán thực tiễn cơ bản.',
    'Vận dụng: Giải hoàn chỉnh bài toán thực tế tổng hợp và bài toán hệ chứa tham số.',
  ].join('\n'),
  'luyen-tap-chung-2-1': [
    'Biết: Nêu lại phương pháp giải phương trình quy về bậc nhất và các tính chất bất đẳng thức.',
    'Hiểu: Giải phương trình tích, phương trình chứa ẩn ở mẫu và so sánh biểu thức bằng bất đẳng thức.',
    'Vận dụng: Chứng minh bất đẳng thức đơn giản và giải bài toán kết hợp ĐKXĐ.',
  ].join('\n'),
  'bai-cuoi-chuong-2': [
    'Biết: Tổng hợp cách giải phương trình quy về bậc nhất, bất đẳng thức và bất phương trình bậc nhất một ẩn.',
    'Hiểu: Giải thành thạo phương trình chứa ẩn ở mẫu và bất phương trình bậc nhất một ẩn.',
    'Vận dụng: Giải quyết bài toán thực tiễn lập bất phương trình và chứng minh bất đẳng thức.',
  ].join('\n'),
  'luyen-tap-chung-3-1': [
    'Biết: Nhắc lại ĐKXĐ của căn thức √A, hằng đẳng thức √(A²) = |A| và phép khai căn tích, thương.',
    'Hiểu: Rút gọn và tính giá trị biểu thức số, biểu thức chữ chứa căn thức bậc hai.',
    'Vận dụng: Phối hợp tách – gộp căn và xét dấu biểu thức trong giá trị tuyệt đối.',
  ].join('\n'),
  'luyen-tap-chung-3-2': [
    'Biết: Nhắc lại các phép biến đổi đưa thừa số, trục căn thức ở mẫu và khái niệm căn bậc ba.',
    'Hiểu: Trục căn thức ở mẫu, rút gọn biểu thức tổng hợp chứa căn bậc hai và căn bậc ba.',
    'Vận dụng: Giải bài toán rút gọn tổng hợp kèm câu hỏi phụ tìm x nguyên, GTLN/GTNN.',
  ].join('\n'),
  'bai-cuoi-chuong-3': [
    'Biết: Tổng hợp toàn bộ phép biến đổi căn thức bậc hai và căn bậc ba.',
    'Hiểu: Thực hiện thành thạo các bài toán rút gọn và tính giá trị biểu thức chứa căn.',
    'Vận dụng: Giải bài toán tổng hợp rút gọn căn thức ôn thi tuyển sinh vào lớp 10.',
  ].join('\n'),
  'luyen-tap-chung-4-1': [
    'Biết: Nhắc lại tỉ số lượng giác góc nhọn và các hệ thức cạnh – góc trong tam giác vuông.',
    'Hiểu: Giải tam giác vuông, tính cạnh và góc khi biết hai yếu tố.',
    'Vận dụng: Vận dụng tam giác vuông tính chiều cao, khoảng cách trong bài toán thực tiễn.',
  ].join('\n'),
  'bai-cuoi-chuong-4': [
    'Biết: Hệ thống hóa tỉ số lượng giác góc nhọn và hệ thức lượng trong tam giác vuông.',
    'Hiểu: Tính giá trị biểu thức lượng giác và giải tam giác vuông.',
    'Vận dụng: Giải bài toán đo đạc thực tế phối hợp nhiều tam giác vuông.',
  ].join('\n'),
  'luyen-tap-chung-5-1': [
    'Biết: Ôn tập định nghĩa đường tròn, liên hệ dây cung – cung, độ dài cung và diện tích hình quạt.',
    'Hiểu: Tính độ dài cung, diện tích hình quạt tròn, hình vành khuyên và khoảng cách tâm đến dây.',
    'Vận dụng: Giải bài toán hình học tổng hợp và thực tiễn về cung, dây và hình quạt tròn.',
  ].join('\n'),
  'luyen-tap-chung-5-2': [
    'Biết: Nhắc lại vị trí tương đối của đường thẳng và đường tròn, vị trí tương đối của hai đường tròn.',
    'Hiểu: Vận dụng dấu hiệu nhận biết tiếp tuyến và tính chất hai tiếp tuyến cắt nhau.',
    'Vận dụng: Giải bài toán tổng hợp chứng minh tiếp tuyến, vuông góc và tính độ dài đoạn thẳng.',
  ].join('\n'),
  'bai-cuoi-chuong-5': [
    'Biết: Hệ thống hóa toàn bộ kiến thức Chương V về đường tròn, dây, tiếp tuyến và vị trí tương đối.',
    'Hiểu: Tính số đo cung, độ dài cung, diện tích hình quạt và chứng minh tiếp tuyến cơ bản.',
    'Vận dụng: Giải bài toán hình học đường tròn tổng hợp theo hướng thi vào lớp 10.',
  ].join('\n'),
  'luyen-tap-chung-6-1': [
    'Biết: Nhắc lại tính chất hàm số y = ax² (a ≠ 0) và công thức nghiệm phương trình bậc hai.',
    'Hiểu: Vẽ Parabol y = ax², giải thành thạo phương trình bậc hai một ẩn theo Δ và Δ\'.',
    'Vận dụng: Biện luận giao điểm Parabol – đường thẳng và nghiệm phương trình theo tham số.',
  ].join('\n'),
  'luyen-tap-chung-6-2': [
    'Biết: Nhắc lại định lí Viète và quy trình lập phương trình bậc hai từ bài toán thực tế.',
    'Hiểu: Tính biểu thức đối xứng của hai nghiệm và thiết lập phương trình bậc hai cho bài toán thực tế.',
    'Vận dụng: Tìm tham số m theo điều kiện Viète và giải bài toán năng suất, chuyển động.',
  ].join('\n'),
  'bai-cuoi-chuong-6': [
    'Biết: Hệ thống hóa kiến thức hàm số y = ax², phương trình bậc hai và định lí Viète.',
    'Hiểu: Giải phương trình bậc hai, tìm tham số Viète và vẽ đồ thị Parabol.',
    'Vận dụng: Giải bài toán thực tiễn và bài toán tương giao Parabol – đường thẳng ôn thi vào 10.',
  ].join('\n'),
  'luyen-tap-chung-7-1': [
    'Biết: Nhắc lại khái niệm tần số, tần số tương đối và các dạng biểu đồ biểu diễn.',
    'Hiểu: Lập bảng tần số, tần số tương đối và đọc số liệu từ biểu đồ cột, đoạn thẳng, quạt tròn.',
    'Vận dụng: Phân tích, so sánh dữ liệu thống kê từ nhiều biểu đồ thực tiễn.',
  ].join('\n'),
  'bai-cuoi-chuong-7': [
    'Biết: Tổng hợp bảng và biểu đồ tần số, tần số tương đối và số liệu ghép nhóm.',
    'Hiểu: Hoàn thiện bảng phân bố ghép nhóm và tính các tỉ lệ tần số tương đối.',
    'Vận dụng: Đánh giá và rút ra kết luận thống kê từ bộ số liệu thực tế.',
  ].join('\n'),
  'luyen-tap-chung-8-1': [
    'Biết: Nhắc lại khái niệm phép thử ngẫu nhiên, không gian mẫu Ω và công thức xác suất cổ điển.',
    'Hiểu: Xác định số phần tử n(Ω), n(A) và tính xác suất biến cố P(A) = n(A)/n(Ω).',
    'Vận dụng: Giải bài toán xác suất nhiều bước kết hợp sơ đồ hình cây và điều kiện số học.',
  ].join('\n'),
  'bai-cuoi-chuong-8': [
    'Biết: Hệ thống hóa quy tắc mô tả không gian mẫu và tính xác suất của biến cố đồng khả năng.',
    'Hiểu: Giải các bài toán đếm kết quả và tính xác suất trong tình huống thực tế.',
    'Vận dụng: Phối hợp lập bảng, cây khả năng giải bài toán xác suất tổng hợp.',
  ].join('\n'),
  'luyen-tap-chung-9-1': [
    'Biết: Nhắc lại tính chất góc nội tiếp và đường tròn ngoại tiếp, nội tiếp tam giác.',
    'Hiểu: Tính số đo góc nội tiếp, góc ở tâm và bán kính đường tròn ngoại tiếp, nội tiếp tam giác.',
    'Vận dụng: Vận dụng góc nội tiếp chứng minh tam giác đồng dạng và đẳng thức hình học.',
  ].join('\n'),
  'luyen-tap-chung-9-2': [
    'Biết: Nhắc lại dấu hiệu nhận biết, tính chất tứ giác nội tiếp và công thức góc đa giác đều.',
    'Hiểu: Chứng minh tứ giác nội tiếp và tính góc, phép quay giữ nguyên đa giác đều.',
    'Vận dụng: Giải bài toán tổng hợp tứ giác nội tiếp và bài toán lát nền thực tế.',
  ].join('\n'),
  'bai-cuoi-chuong-9': [
    'Biết: Hệ thống hóa kiến thức góc nội tiếp, đường tròn ngoại/nội tiếp, tứ giác nội tiếp và đa giác đều.',
    'Hiểu: Chứng minh tứ giác nội tiếp và tính số đo góc trong đường tròn.',
    'Vận dụng: Giải câu hình học phẳng nhiều ý chuẩn đề thi tuyển sinh vào lớp 10.',
  ].join('\n'),
  'luyen-tap-chung-10-1': [
    'Biết: Ôn tập công thức diện tích xung quanh, toàn phần và thể tích hình trụ, hình nón, hình cầu.',
    'Hiểu: Tính kích thước, diện tích và thể tích từng hình khối khi biết hai yếu tố.',
    'Vận dụng: Giải bài toán thực tiễn ghép nhiều hình khối trụ – nón – cầu.',
  ].join('\n'),
  'bai-cuoi-chuong-10': [
    'Biết: Tổng hợp toàn bộ công thức tính diện tích và thể tích hình trụ, hình nón, hình cầu.',
    'Hiểu: Giải thành thạo bài tập tính toán diện tích, thể tích hình học trực quan.',
    'Vận dụng: Giải bài toán thực tế về vật dụng, công trình có dạng ghép các hình khối.',
  ].join('\n'),
  'th-1a': [
    'Biết: Nêu công thức nồng độ phần trăm và nồng độ mol liên hệ đến lập hệ phương trình.',
    'Hiểu: Tính khối lượng chất tan và lượng dung dịch cần pha trộn.',
    'Vận dụng: Giải bài toán pha chế dung dịch thực tế bằng phương trình và hệ phương trình.',
  ].join('\n'),
  'th-1': [
    'Biết: Nêu cách sử dụng giác kế đo góc nâng và công thức tỉ số lượng giác.',
    'Hiểu: Thiết lập mô hình tam giác vuông từ số liệu đo đạc gián tiếp.',
    'Vận dụng: Tính chiều cao vật thể và khoảng cách giữa hai điểm không đến trực tiếp được.',
  ].join('\n'),
  'th-2': [
    'Biết: Nêu các lệnh cơ bản trên phần mềm GeoGebra để vẽ đồ thị và giải phương trình, hệ phương trình.',
    'Hiểu: Đọc tọa độ giao điểm và kiểm chứng nghiệm phương trình, hệ phương trình bằng GeoGebra.',
    'Vận dụng: Mô phỏng trực quan sự tương giao giữa đường thẳng và Parabol y = ax².',
  ].join('\n'),
  'th-3': [
    'Biết: Nêu các hàm bảng tính (COUNTIF, FREQUENCY) để lập bảng tần số và tần số tương đối.',
    'Hiểu: Tổ chức bảng số liệu và chọn loại biểu đồ phù hợp (cột, quạt tròn, đoạn thẳng).',
    'Vận dụng: Trình bày và phân tích báo cáo thống kê trực quan từ dữ liệu thực tế.',
  ].join('\n'),
  'on-tap-cuoi-nam': [
    'Biết: Hệ thống hóa toàn bộ trọng tâm Đại số, Hình học, Thống kê và Xác suất Toán 9.',
    'Hiểu: Vận dụng thành thạo kĩ năng giải phương trình, căn thức, hàm số và hình học đường tròn.',
    'Vận dụng: Giải đề tổng hợp chuẩn cấu trúc ôn thi cuối năm và tuyển sinh vào lớp 10.',
  ].join('\n'),
};

export const LUYEN_TAP_CHUNG_COVERED_LESSONS: Record<string, string[]> = {
  'luyen-tap-chung-1-1': ['bai-1', 'bai-2'],
  'luyen-tap-chung-2-1': ['bai-4', 'bai-5'],
  'luyen-tap-chung-3-1': ['bai-7', 'bai-8'],
  'luyen-tap-chung-3-2': ['bai-9', 'bai-10'],
  'luyen-tap-chung-4-1': ['bai-11', 'bai-12'],
  'luyen-tap-chung-5-1': ['bai-13', 'bai-14', 'bai-15'],
  'luyen-tap-chung-5-2': ['bai-16', 'bai-17'],
  'luyen-tap-chung-6-1': ['bai-18', 'bai-19'],
  'luyen-tap-chung-6-2': ['bai-20', 'bai-21'],
  'luyen-tap-chung-7-1': ['bai-22', 'bai-23'],
  'luyen-tap-chung-8-1': ['bai-25', 'bai-26'],
  'luyen-tap-chung-9-1': ['bai-27', 'bai-28'],
  'luyen-tap-chung-9-2': ['bai-29', 'bai-30'],
  'luyen-tap-chung-10-1': ['bai-31', 'bai-32'],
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
  const chapterTitle = formatChapterDisplayTitle(chap);
  if (lessonId && lessonId !== 'all') {
    const lesson = chap.lessons.find((l) => l.id === lessonId);
    if (lesson) {
      const lessonTitle = formatLessonDisplayTitle(lesson);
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
    (l) =>
      !String(l.id).includes('cuoi-chuong') &&
      !String(l.id).includes('on-tap') &&
      !String(l.id).includes('luyen-tap-chung')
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
  rowId?: string,
  extra?: Partial<
    Pick<
      ExamMatrixRow,
      | 'lessonIds'
      | 'topicLabel'
      | 'topicGroupId'
      | 'topicGroupTitle'
      | 'unitLabel'
      | 'specObjective'
      | 'cellPoints'
      | 'essayOrder'
    >
  >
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
    ...(extra?.lessonIds ? { lessonIds: [...extra.lessonIds] } : {}),
    topicLabel: extra?.topicLabel || info.topicLabel,
    ...(extra?.topicGroupId ? { topicGroupId: extra.topicGroupId } : {}),
    ...(extra?.topicGroupTitle ? { topicGroupTitle: extra.topicGroupTitle } : {}),
    ...(extra?.unitLabel ? { unitLabel: extra.unitLabel } : {}),
    specObjective: extra?.specObjective || info.specObjective,
    levels: fullLevels,
    ...(extra?.cellPoints ? { cellPoints: extra.cellPoints } : {}),
    ...(extra?.essayOrder !== undefined ? { essayOrder: extra.essayOrder } : {}),
  };
}

export function resolveMatrixCellUnitPoints(
  row: ExamMatrixRow,
  diff: Difficulty,
  type: QuestionType,
  pointsPerType: Record<QuestionType, number>,
  tfCountMode: MatrixTfCountMode = 'question'
): number {
  const custom = row.cellPoints?.[diff]?.[type];
  if (typeof custom === 'number' && Number.isFinite(custom) && custom >= 0) {
    return custom;
  }
  if (type === 'true_false' && tfCountMode === 'statement') {
    return Number(((Number(pointsPerType.true_false) || 0) / 4).toFixed(4));
  }
  return Number(pointsPerType[type]) || 0;
}

export interface ExamMatrixPresetTemplate {
  id: ExamMatrixPresetId;
  presetRevision?: number;
  label: string;
  shortLabel: string;
  badge: string;
  levelMode: MatrixLevelMode;
  tfCountMode?: MatrixTfCountMode;
  isAnGiang?: boolean;
  examTitle: string;
  durationMinutes: number;
  pointsPerType: Record<QuestionType, number>;
  matrixNotes?: string[];
  buildRows: () => ExamMatrixRow[];
}

export const EXAM_MATRIX_PRESETS: ExamMatrixPresetTemplate[] = [
  {
    id: 'ag_final_1',
    presetRevision: 2,
    label: 'Sở GD An Giang - Cuối HK1 (Chuẩn 3 mức độ)',
    shortLabel: 'Sở GD An Giang - Cuối HK1',
    badge: '3 mức độ · 12 TN + 2 Đ/S (8 ý) + 4 TLN + 4 TL (5 ý)',
    levelMode: '3_levels',
    tfCountMode: 'statement',
    isAnGiang: true,
    examTitle: 'ĐỀ KIỂM TRA CUỐI HỌC KỲ I KHỐI 9',
    durationMinutes: 90,
    pointsPerType: { mcq: 0.25, true_false: 1.0, short_answer: 0.5, essay: 0.6 },
    matrixNotes: [
      'Cấu trúc đề gồm 22 câu (29 ý): phần trắc nghiệm khách quan (7,0 điểm) gồm 12 câu nhiều lựa chọn (0,25 điểm/câu), 02 câu Đúng – Sai (08 ý, 0,25 điểm/ý) và 04 câu trả lời ngắn (0,5 điểm/câu); phần tự luận (3,0 điểm) gồm 04 bài (05 ý).',
      'Phân bổ điểm phần tự luận: Bài 1 (0,5 điểm, mức Biết): phương trình quy về phương trình bậc nhất một ẩn; Bài 2 (0,5 điểm, mức Hiểu): rút gọn, tính giá trị biểu thức chứa căn thức; Bài 3 (1,0 điểm, mức Vận dụng): giải bài toán thực tiễn bằng cách lập hệ hai phương trình bậc nhất hai ẩn; Bài 4 (1,0 điểm): ý a) tiếp tuyến của đường tròn (0,5 điểm, mức Hiểu), ý b) độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên (0,5 điểm, mức Vận dụng).',
    ],
    buildRows: () => [
      // TT 1: Phương trình và hệ hai phương trình bậc nhất hai ẩn
      createMatrixRow(
        'chuong-2',
        'bai-4',
        { NB: { mcq: 1, essay: 1 } },
        'ag_f1_u1',
        {
          topicGroupId: 'ag_f1_g1',
          topicGroupTitle: 'Phương trình và hệ hai phương trình bậc nhất hai ẩn',
          unitLabel:
            'Phương trình quy về phương trình bậc nhất một ẩn (phương trình tích, phương trình chứa ẩn ở mẫu thức).',
          topicLabel:
            'Phương trình quy về phương trình bậc nhất một ẩn (phương trình tích, phương trình chứa ẩn ở mẫu thức)',
          specObjective: LESSON_SPEC_OBJECTIVES['bai-4'],
          cellPoints: { NB: { essay: 0.5 } },
          essayOrder: 1,
        }
      ),
      createMatrixRow(
        'chuong-1',
        'all',
        { NB: { mcq: 1 }, TH: { mcq: 1 }, VD: { essay: 1 } },
        'ag_f1_u2',
        {
          lessonIds: ['bai-1', 'bai-2', 'bai-3'],
          topicGroupId: 'ag_f1_g1',
          topicGroupTitle: 'Phương trình và hệ hai phương trình bậc nhất hai ẩn',
          unitLabel:
            'Phương trình và hệ hai phương trình bậc nhất hai ẩn; giải quyết vấn đề thực tiễn gắn với hệ hai phương trình bậc nhất hai ẩn.',
          topicLabel:
            'Phương trình và hệ hai PT bậc nhất hai ẩn; giải quyết vấn đề thực tiễn',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-1'],
            LESSON_SPEC_OBJECTIVES['bai-2'],
            LESSON_SPEC_OBJECTIVES['bai-3'],
          ].join('\n'),
          cellPoints: { VD: { essay: 1.0 } },
          essayOrder: 3,
        }
      ),
      // TT 2: Bất đẳng thức. Bất phương trình bậc nhất một ẩn
      createMatrixRow(
        'chuong-2',
        'bai-5',
        { NB: { mcq: 1, true_false: 2 }, TH: { mcq: 1, true_false: 1 }, VD: { true_false: 1 } },
        'ag_f1_u3',
        {
          lessonIds: ['bai-5', 'bai-6'],
          topicGroupId: 'ag_f1_g2',
          topicGroupTitle: 'Bất đẳng thức. Bất phương trình bậc nhất một ẩn',
          unitLabel: 'Bất đẳng thức và bất phương trình bậc nhất một ẩn.',
          topicLabel: 'Bất đẳng thức và bất phương trình bậc nhất một ẩn',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-5'],
            LESSON_SPEC_OBJECTIVES['bai-6'],
          ].join('\n'),
        }
      ),
      // TT 3: Căn bậc hai và căn bậc ba
      createMatrixRow(
        'chuong-3',
        'bai-7',
        { NB: { mcq: 1, short_answer: 1 } },
        'ag_f1_u4',
        {
          lessonIds: ['bai-7', 'bai-10'],
          topicGroupId: 'ag_f1_g3',
          topicGroupTitle: 'Căn bậc hai và căn bậc ba',
          unitLabel: 'Căn bậc hai và căn bậc ba của số thực.',
          topicLabel: 'Căn bậc hai và căn bậc ba của số thực',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-7'],
            LESSON_SPEC_OBJECTIVES['bai-10'],
          ].join('\n'),
        }
      ),
      createMatrixRow(
        'chuong-3',
        'bai-9',
        { NB: { mcq: 1 }, TH: { short_answer: 1, essay: 1 } },
        'ag_f1_u5',
        {
          lessonIds: ['bai-8', 'bai-9'],
          topicGroupId: 'ag_f1_g3',
          topicGroupTitle: 'Căn bậc hai và căn bậc ba',
          unitLabel: 'Căn thức bậc hai và căn thức bậc ba của biểu thức đại số.',
          topicLabel: 'Căn thức bậc hai và căn thức bậc ba của biểu thức đại số',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-8'],
            LESSON_SPEC_OBJECTIVES['bai-9'],
          ].join('\n'),
          cellPoints: { TH: { essay: 0.5 } },
          essayOrder: 2,
        }
      ),
      // TT 4: Hệ thức lượng trong tam giác vuông
      createMatrixRow(
        'chuong-4',
        'bai-11',
        { NB: { mcq: 1 }, TH: { mcq: 1 }, VD: { short_answer: 1 } },
        'ag_f1_u6',
        {
          lessonIds: ['bai-11', 'bai-12'],
          topicGroupId: 'ag_f1_g4',
          topicGroupTitle: 'Hệ thức lượng trong tam giác vuông',
          unitLabel:
            'Tỉ số lượng giác của góc nhọn. Một số hệ thức về cạnh và góc trong tam giác vuông; giải quyết vấn đề thực tiễn gắn với tỉ số lượng giác.',
          topicLabel:
            'Tỉ số lượng giác của góc nhọn; hệ thức cạnh-góc và ứng dụng thực tiễn',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-11'],
            LESSON_SPEC_OBJECTIVES['bai-12'],
          ].join('\n'),
        }
      ),
      // TT 5: Đường tròn
      createMatrixRow(
        'chuong-5',
        'bai-13',
        { NB: { mcq: 1 }, TH: { mcq: 1 } },
        'ag_f1_u7',
        {
          lessonIds: ['bai-13', 'bai-17'],
          topicGroupId: 'ag_f1_g5',
          topicGroupTitle: 'Đường tròn',
          unitLabel: 'Đường tròn. Vị trí tương đối của hai đường tròn.',
          topicLabel: 'Đường tròn. Vị trí tương đối của hai đường tròn',
          specObjective: [
            LESSON_SPEC_OBJECTIVES['bai-13'],
            LESSON_SPEC_OBJECTIVES['bai-17'],
          ].join('\n'),
        }
      ),
      createMatrixRow(
        'chuong-5',
        'bai-14',
        { NB: { mcq: 1 } },
        'ag_f1_u8',
        {
          topicGroupId: 'ag_f1_g5',
          topicGroupTitle: 'Đường tròn',
          unitLabel: 'Góc ở tâm.',
          topicLabel: 'Góc ở tâm',
          specObjective: LESSON_SPEC_OBJECTIVES['bai-14'],
        }
      ),
      createMatrixRow(
        'chuong-5',
        'bai-16',
        { NB: { true_false: 2 }, TH: { true_false: 1, essay: 1 }, VD: { true_false: 1 } },
        'ag_f1_u9',
        {
          topicGroupId: 'ag_f1_g5',
          topicGroupTitle: 'Đường tròn',
          unitLabel:
            'Vị trí tương đối của đường thẳng và đường tròn. Tiếp tuyến của đường tròn.',
          topicLabel:
            'Vị trí tương đối của đường thẳng và đường tròn. Tiếp tuyến của đường tròn',
          specObjective: LESSON_SPEC_OBJECTIVES['bai-16'],
          cellPoints: { TH: { essay: 0.5 } },
          essayOrder: 4,
        }
      ),
      createMatrixRow(
        'chuong-5',
        'bai-15',
        { VD: { short_answer: 1, essay: 1 } },
        'ag_f1_u10',
        {
          topicGroupId: 'ag_f1_g5',
          topicGroupTitle: 'Đường tròn',
          unitLabel:
            'Độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên; giải quyết vấn đề thực tiễn gắn với đường tròn.',
          topicLabel:
            'Độ dài cung tròn, diện tích hình quạt tròn, hình vành khuyên và thực tiễn',
          specObjective: LESSON_SPEC_OBJECTIVES['bai-15'],
          cellPoints: { VD: { essay: 0.5 } },
          essayOrder: 5,
        }
      ),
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
  levelMode: MatrixLevelMode = '4_levels',
  tfCountMode: MatrixTfCountMode = 'question'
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
        const unitPts = resolveMatrixCellUnitPoints(row, targetDiff, type, pointsPerType, tfCountMode);
        const pts = cnt * unitPts;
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

function doesQuestionMatchTopic(q: Question, row: ExamMatrixRow): boolean {
  if (q.chapterId !== row.chapterId) return false;
  if (row.lessonIds && row.lessonIds.length > 0) {
    if (row.lessonIds.some((id) => id.startsWith('bai-cuoi-chuong-') || id === 'on-tap-cuoi-nam')) {
      return true;
    }
    const expanded = new Set<string>();
    row.lessonIds.forEach((id) => {
      expanded.add(id);
      const cov = LUYEN_TAP_CHUNG_COVERED_LESSONS[id];
      cov?.forEach((c) => expanded.add(c));
    });
    return Boolean(q.lessonId && expanded.has(q.lessonId));
  }
  if (row.lessonId && row.lessonId !== 'all') {
    if (row.lessonId.startsWith('bai-cuoi-chuong-') || row.lessonId === 'on-tap-cuoi-nam') {
      return true;
    }
    const covered = LUYEN_TAP_CHUNG_COVERED_LESSONS[row.lessonId];
    if (covered) {
      return q.lessonId === row.lessonId || (Boolean(q.lessonId) && covered.includes(q.lessonId!));
    }
    return q.lessonId === row.lessonId;
  }
  return true;
}

function doesQuestionMatchSlot(
  item: MatrixPoolItem,
  row: ExamMatrixRow,
  diff: Difficulty,
  type: QuestionType,
  levelMode: MatrixLevelMode = '4_levels',
  ignoreDifficulty = false
): boolean {
  const q = item.question;
  if (q.type !== type) return false;
  if (!ignoreDifficulty) {
    const diffMatches =
      levelMode === '3_levels' && diff === 'VD'
        ? q.difficulty === 'VD' || q.difficulty === 'VDC'
        : q.difficulty === diff;
    if (!diffMatches) return false;
  }
  if (item.assignedRowId) {
    return item.assignedRowId === row.rowId;
  }
  return doesQuestionMatchTopic(q, row);
}

function isRowLessonSpecific(row: ExamMatrixRow): boolean {
  return Boolean(
    (row.lessonIds && row.lessonIds.length > 0) || (row.lessonId && row.lessonId !== 'all')
  );
}

function scoreTfStatementProfileMatch(
  q: Question,
  requestedByDiff: Partial<Record<Difficulty, number>>,
  levelMode: MatrixLevelMode
): number {
  const stmts = q.tfStatements || [];
  if (stmts.length === 0) return 0;
  const avail: Record<Difficulty, number> = { NB: 0, TH: 0, VD: 0, VDC: 0 };
  stmts.forEach((s) => {
    const rawDiff = s.difficulty;
    if (!rawDiff) return;
    const mapped: Difficulty = levelMode === '3_levels' && rawDiff === 'VDC' ? 'VD' : rawDiff;
    avail[mapped] += 1;
  });
  let overlap = 0;
  let hasStatementTags = false;
  DIFFICULTIES.forEach((d) => {
    if (avail[d] > 0) hasStatementTags = true;
    overlap += Math.min(avail[d], requestedByDiff[d] || 0);
  });
  return hasStatementTags ? overlap : 0;
}

function scaleEssayRubric(q: Question, targetPoints: number): Question {
  const roundedTarget = Number(targetPoints.toFixed(2));
  if (q.type !== 'essay' || !q.essayRubric || q.essayRubric.length === 0) {
    return { ...q, defaultPoints: roundedTarget };
  }
  const origSum = q.essayRubric.reduce((s, r) => s + (Number(r.points) || 0), 0);
  if (origSum <= 0 || Math.abs(origSum - roundedTarget) < 0.005) {
    return { ...q, defaultPoints: roundedTarget };
  }
  const ratio = roundedTarget / origSum;
  let running = 0;
  const scaledRubric = q.essayRubric.map((r, idx) => {
    if (idx === q.essayRubric!.length - 1) {
      const remainder = Math.max(0, Number((roundedTarget - running).toFixed(2)));
      return { ...r, points: remainder };
    }
    const scaled = Math.max(0, Number((Math.round(r.points * ratio * 20) / 20).toFixed(2)));
    running += scaled;
    return { ...r, points: scaled };
  });
  return {
    ...q,
    defaultPoints: roundedTarget,
    essayRubric: scaledRubric,
  };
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
  levelMode: MatrixLevelMode = '4_levels',
  tfCountMode: MatrixTfCountMode = 'question'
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
    const aSpec = isRowLessonSpecific(a) ? 0 : 1;
    const bSpec = isRowLessonSpecific(b) ? 0 : 1;
    return aSpec - bSpec;
  });

  const usedIds = new Set<string>();
  const cellStatus: Record<string, { requested: number; available: number; missing: number }> = {};
  const shortages: MatrixShortageItem[] = [];
  let totalMissing = 0;

  for (const row of orderedRows) {
    const meta = buildDefaultTopicInfo(row.chapterId, row.lessonId);
    for (const type of QUESTION_TYPES) {
      if (type === 'true_false' && tfCountMode === 'statement') {
        const reqByDiff: Partial<Record<Difficulty, number>> = {};
        let totalReqStmts = 0;
        let dominantDiff: Difficulty = 'TH';
        let dominantCount = -1;
        for (const diff of activeDiffs) {
          const req = Math.max(0, Math.round(Number(row.levels[diff]?.true_false) || 0));
          reqByDiff[diff] = req;
          totalReqStmts += req;
          if (req > dominantCount) {
            dominantCount = req;
            dominantDiff = diff;
          }
        }

        if (totalReqStmts === 0) {
          for (const diff of activeDiffs) {
            cellStatus[`${row.rowId}|${diff}|true_false`] = { requested: 0, available: 0, missing: 0 };
          }
          continue;
        }

        const neededQuestions = Math.ceil(totalReqStmts / 4);
        const matching = deduped
          .filter(
            (item) =>
              !usedIds.has(item.question.id) &&
              doesQuestionMatchSlot(item, row, dominantDiff, 'true_false', levelMode, true)
          )
          .sort(
            (a, b) =>
              scoreTfStatementProfileMatch(b.question, reqByDiff, levelMode) -
              scoreTfStatementProfileMatch(a.question, reqByDiff, levelMode)
          );

        const takeQuestions = Math.min(neededQuestions, matching.length);
        for (let i = 0; i < takeQuestions; i++) {
          usedIds.add(matching[i].question.id);
        }

        const missingQuestions = Math.max(0, neededQuestions - takeQuestions);
        const availableStmts = matching.length * 4;
        const missingStmts = Math.max(0, totalReqStmts - takeQuestions * 4);
        let remainingMissingStmts = missingStmts;

        for (const diff of activeDiffs) {
          const req = reqByDiff[diff] || 0;
          const key = `${row.rowId}|${diff}|true_false`;
          if (req === 0) {
            cellStatus[key] = { requested: 0, available: 0, missing: 0 };
            continue;
          }
          const cellMiss = Math.min(req, remainingMissingStmts);
          remainingMissingStmts = Math.max(0, remainingMissingStmts - cellMiss);
          cellStatus[key] = {
            requested: req,
            available: missingQuestions === 0 ? Math.max(req, matching.length * req) : Math.max(0, availableStmts),
            missing: cellMiss,
          };
        }

        if (missingQuestions > 0) {
          totalMissing += missingQuestions;
          shortages.push({
            rowId: row.rowId,
            chapterId: row.chapterId,
            chapterTitle: meta.chapterTitle,
            lessonId: row.lessonId && row.lessonId !== 'all' ? row.lessonId : undefined,
            lessonTitle: meta.lessonTitle,
            topicLabel: row.unitLabel || row.topicLabel || meta.topicLabel,
            difficulty: dominantDiff,
            type: 'true_false',
            requested: neededQuestions,
            available: matching.length,
            missing: missingQuestions,
          });
        }
        continue;
      }

      for (const diff of activeDiffs) {
        const requested = Math.max(0, Math.round(Number(row.levels[diff]?.[type]) || 0));
        const key = `${row.rowId}|${diff}|${type}`;

        if (requested === 0) {
          cellStatus[key] = { requested: 0, available: 0, missing: 0 };
          continue;
        }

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
            topicLabel: row.unitLabel || row.topicLabel || meta.topicLabel,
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
  shuffleOptions: boolean,
  preserveTfStatementOrder = false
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
    if (preserveTfStatementOrder) {
      const rank: Record<Difficulty, number> = { NB: 0, TH: 1, VD: 2, VDC: 3 };
      if (statements.some((s) => Boolean(s.difficulty))) {
        statements = [...statements].sort(
          (a, b) =>
            (a.difficulty ? rank[a.difficulty] : 1) -
            (b.difficulty ? rank[b.difficulty] : 1)
        );
      }
    } else if (shuffleOptions) {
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
  tfCountMode?: MatrixTfCountMode;
  pointsPerType?: Record<QuestionType, number>;
}): MatrixDrawResult {
  const {
    rows,
    bank,
    extraItems = [],
    examCode,
    shuffleQuestions,
    shuffleOptions,
    levelMode = '4_levels',
    tfCountMode = 'question',
    pointsPerType = {
      mcq: PART_META.mcq.defaultPoints,
      true_false: PART_META.true_false.defaultPoints,
      short_answer: PART_META.short_answer.defaultPoints,
      essay: PART_META.essay.defaultPoints,
    },
  } = params;
  const rng = seededRandom(`${examCode || '101'}_matrix`);
  const effectiveRows = normalizeRowsForLevelMode(rows, levelMode);
  const activeDiffs = getActiveDifficulties(levelMode);
  const rowIndexMap = new Map(effectiveRows.map((r, i) => [r.rowId, i]));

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
    const aSpec = isRowLessonSpecific(a) ? 0 : 1;
    const bSpec = isRowLessonSpecific(b) ? 0 : 1;
    return aSpec - bSpec;
  });

  const usedIds = new Set<string>();
  const shortages: MatrixShortageItem[] = [];
  const drawnSlots: Array<{
    row: ExamMatrixRow;
    diff: Difficulty;
    extraDiffs?: Difficulty[];
    type: QuestionType;
    question: Question;
  }> = [];

  for (const row of orderedRows) {
    const meta = buildDefaultTopicInfo(row.chapterId, row.lessonId);
    for (const type of QUESTION_TYPES) {
      if (type === 'true_false' && tfCountMode === 'statement') {
        const reqByDiff: Partial<Record<Difficulty, number>> = {};
        const flatDiffs: Difficulty[] = [];
        let dominantDiff: Difficulty = 'TH';
        let dominantCount = -1;
        for (const diff of activeDiffs) {
          const req = Math.max(0, Math.round(Number(row.levels[diff]?.true_false) || 0));
          reqByDiff[diff] = req;
          for (let k = 0; k < req; k++) flatDiffs.push(diff);
          if (req > dominantCount) {
            dominantCount = req;
            dominantDiff = diff;
          }
        }
        if (flatDiffs.length === 0) continue;

        const neededQuestions = Math.ceil(flatDiffs.length / 4);
        const explicitPool = deduped.filter(
          (item) =>
            !usedIds.has(item.question.id) &&
            item.assignedRowId === row.rowId &&
            doesQuestionMatchSlot(item, row, dominantDiff, 'true_false', levelMode, true)
        );
        const generalPool = deduped.filter(
          (item) =>
            !usedIds.has(item.question.id) &&
            !item.assignedRowId &&
            doesQuestionMatchSlot(item, row, dominantDiff, 'true_false', levelMode, true)
        );

        const rankTfPool = (items: MatrixPoolItem[]) => {
          const balanced = shuffleArray(
            items.filter((x) => isBalancedTrueFalse(x.question)),
            rng
          ).sort(
            (a, b) =>
              scoreTfStatementProfileMatch(b.question, reqByDiff, levelMode) -
              scoreTfStatementProfileMatch(a.question, reqByDiff, levelMode)
          );
          const others = shuffleArray(
            items.filter((x) => !isBalancedTrueFalse(x.question)),
            rng
          ).sort(
            (a, b) =>
              scoreTfStatementProfileMatch(b.question, reqByDiff, levelMode) -
              scoreTfStatementProfileMatch(a.question, reqByDiff, levelMode)
          );
          return [...balanced, ...others];
        };

        const candidates = [...rankTfPool(explicitPool), ...rankTfPool(generalPool)];
        const picked = candidates.slice(0, neededQuestions);
        picked.forEach((item, pIdx) => {
          usedIds.add(item.question.id);
          const sliceDiffs = flatDiffs.slice(pIdx * 4, (pIdx + 1) * 4);
          const uniqueDiffs = Array.from(new Set(sliceDiffs));
          const qStmtPts =
            Math.max(1, sliceDiffs.length) *
            resolveMatrixCellUnitPoints(row, dominantDiff, 'true_false', pointsPerType, 'statement');
          const prepared = {
            ...prepareQuestionVariant(item.question, rng, shuffleOptions, true),
            defaultPoints: Number(qStmtPts.toFixed(2)),
          };
          drawnSlots.push({
            row,
            diff: uniqueDiffs[0] || dominantDiff,
            extraDiffs: uniqueDiffs,
            type: 'true_false',
            question: prepared,
          });
        });

        if (picked.length < neededQuestions) {
          shortages.push({
            rowId: row.rowId,
            chapterId: row.chapterId,
            chapterTitle: meta.chapterTitle,
            lessonId: row.lessonId && row.lessonId !== 'all' ? row.lessonId : undefined,
            lessonTitle: meta.lessonTitle,
            topicLabel: row.unitLabel || row.topicLabel || meta.topicLabel,
            difficulty: dominantDiff,
            type: 'true_false',
            requested: neededQuestions,
            available: picked.length,
            missing: neededQuestions - picked.length,
          });
        }
        continue;
      }

      for (const diff of activeDiffs) {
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
          if (type === 'true_false') {
            const balanced = shuffleArray(
              items.filter((x) => isBalancedTrueFalse(x.question)),
              rng
            );
            const others = shuffleArray(
              items.filter((x) => !isBalancedTrueFalse(x.question)),
              rng
            );
            return [...balanced, ...others];
          }
          if (row.unitLabel?.includes('Góc ở tâm')) {
            const matched = shuffleArray(
              items.filter((x) => /góc ở tâm/i.test(x.question.prompt)),
              rng
            );
            const others = shuffleArray(
              items.filter((x) => !/góc ở tâm/i.test(x.question.prompt)),
              rng
            );
            return [...matched, ...others];
          }
          if (row.unitLabel?.includes('biểu thức đại số')) {
            const isAlgebraic = (q: Question) =>
              /\$[^$]*(?:\b[xyab]\b|\\sqrt(?:\[3\])?\{[^}]*[xyab][^}]*\})[^$]*\$/.test(q.prompt);
            const matched = shuffleArray(
              items.filter((x) => isAlgebraic(x.question)),
              rng
            );
            const others = shuffleArray(
              items.filter((x) => !isAlgebraic(x.question)),
              rng
            );
            return [...matched, ...others];
          }
          if (
            (type === 'essay' || type === 'short_answer') &&
            (row.unitLabel?.includes('thực tiễn') || row.lessonIds?.includes('bai-3'))
          ) {
            const realLife = shuffleArray(
              items.filter((x) => x.question.isRealLife || x.question.lessonId === 'bai-3'),
              rng
            );
            const others = shuffleArray(
              items.filter((x) => !x.question.isRealLife && x.question.lessonId !== 'bai-3'),
              rng
            );
            return [...realLife, ...others];
          }
          return shuffleArray(items, rng);
        };

        const candidates = [...sortTypePool(explicitPool), ...sortTypePool(generalPool)];
        const picked = candidates.slice(0, requested);
        const cellCustomPts = row.cellPoints?.[diff]?.[type];

        picked.forEach((item) => {
          usedIds.add(item.question.id);
          let prepared = prepareQuestionVariant(
            item.question,
            rng,
            shuffleOptions,
            tfCountMode === 'statement'
          );
          if (typeof cellCustomPts === 'number' && Number.isFinite(cellCustomPts)) {
            prepared =
              prepared.type === 'essay'
                ? scaleEssayRubric(prepared, cellCustomPts)
                : { ...prepared, defaultPoints: Number(cellCustomPts.toFixed(2)) };
          }
          drawnSlots.push({
            row,
            diff,
            type,
            question: prepared,
          });
        });

        if (picked.length < requested) {
          shortages.push({
            rowId: row.rowId,
            chapterId: row.chapterId,
            chapterTitle: meta.chapterTitle,
            lessonId: row.lessonId && row.lessonId !== 'all' ? row.lessonId : undefined,
            lessonTitle: meta.lessonTitle,
            topicLabel: row.unitLabel || row.topicLabel || meta.topicLabel,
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
  const hasCanonicalEssayOrder = drawnSlots.some(
    (s) => s.type === 'essay' && (s.row.essayOrder !== undefined || s.row.cellPoints !== undefined)
  );

  for (const type of QUESTION_TYPES) {
    let partItems = drawnSlots.filter((s) => s.type === type);
    if (type === 'essay' && hasCanonicalEssayOrder) {
      partItems = [...partItems].sort((a, b) => {
        const orderA = a.row.essayOrder ?? (rowIndexMap.get(a.row.rowId) ?? 0);
        const orderB = b.row.essayOrder ?? (rowIndexMap.get(b.row.rowId) ?? 0);
        return orderA - orderB;
      });
    } else if (shuffleQuestions) {
      partItems = shuffleArray(partItems, rng);
    }
    partItems.forEach((slot, idx) => {
      finalQuestions.push(slot.question);
      const assignedDiffs =
        slot.extraDiffs && slot.extraDiffs.length > 0 ? slot.extraDiffs : [slot.diff];
      assignedDiffs.forEach((d) => {
        assignments.push({
          rowId: slot.row.rowId,
          topicLabel: slot.row.topicLabel,
          chapterId: slot.row.chapterId,
          lessonId: slot.row.lessonId,
          difficulty: d,
          type: slot.type,
          questionId: slot.question.id,
          questionNumberInPart: idx + 1,
        });
      });
    });
  }

  shortages.sort((a, b) => (rowIndexMap.get(a.rowId) ?? 0) - (rowIndexMap.get(b.rowId) ?? 0));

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
  hasVariablePoints?: boolean;
  teacherBranding?: ExamConfig['teacherBranding'];
}): ExamConfig {
  const mcqCount = params.questions.filter((q) => q.type === 'mcq').length;
  const tfCount = params.questions.filter((q) => q.type === 'true_false').length;
  const shortCount = params.questions.filter((q) => q.type === 'short_answer').length;
  const essayQuestions = params.questions.filter((q) => q.type === 'essay');
  const essayCount = essayQuestions.length;

  const avgEssayPoints =
    params.hasVariablePoints && essayCount > 0
      ? Number(
          (
            essayQuestions.reduce(
              (sum, q) => sum + (q.defaultPoints || params.pointsPerType.essay),
              0
            ) / essayCount
          ).toFixed(4)
        )
      : params.pointsPerType.essay;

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
    essayPoints: avgEssayPoints,
    durationMinutes: params.durationMinutes,
    examCode: params.examCode.trim() || '101',
    maxViolations: params.maxViolations,
    shuffleQuestions: params.shuffleQuestions,
    shuffleOptions: params.shuffleOptions,
    headerAgencyLine: params.headerAgencyLine?.trim() || undefined,
    schoolYear: params.schoolYear?.trim() || undefined,
    isAnGiangFormat: params.isAnGiangFormat,
    ...(params.hasVariablePoints ? { hasVariablePoints: true } : {}),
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
  totalByLevel: Record<'NB' | 'TH' | 'VD', number>;
  unitPoints: number;
  unitPointsPct: number;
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
  assignments: MatrixQuestionAssignment[] = [],
  tfCountMode: MatrixTfCountMode = 'question'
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
    const cleanChapterTitle =
      row.topicGroupTitle ||
      (chapObj ? chapObj.title : buildDefaultTopicInfo(row.chapterId).chapterTitle);
    const groupKey = row.topicGroupId || row.chapterId;

    const lessonObj =
      row.lessonId && row.lessonId !== 'all'
        ? chapObj?.lessons.find((l) => l.id === row.lessonId)
        : undefined;
    const unitTitle =
      row.unitLabel ||
      (lessonObj
        ? String(lessonObj.number).match(/^\d+$/)
          ? `${lessonObj.number}. ${lessonObj.title}`
          : lessonObj.title
        : cleanChapterTitle);

    let group = groupsMap.get(groupKey);
    if (!group) {
      group = {
        orderIndex: orderedGroups.length + 1,
        chapterId: groupKey,
        chapterTitle: cleanChapterTitle,
        counts: createEmpty3LevelCounts(),
        totalByLevel: { NB: 0, TH: 0, VD: 0 },
        chapterPoints: 0,
        chapterPointsPct: 0,
        units: [],
      };
      groupsMap.set(groupKey, group);
      orderedGroups.push(group);
    }

    const unitCounts = createEmpty3LevelCounts();
    const unitTotalByLevel: Record<'NB' | 'TH' | 'VD', number> = { NB: 0, TH: 0, VD: 0 };
    let unitPoints = 0;
    const questionRefs: AnGiangUnitSpecRow['questionRefs'] = {
      mcq: { NB: [], TH: [], VD: [] },
      true_false: { NB: [], TH: [], VD: [] },
      short_answer: { NB: [], TH: [], VD: [] },
      essay: { NB: [], TH: [], VD: [] },
    };

    for (const type of QUESTION_TYPES) {
      for (const lvl of LEVELS_3) {
        const cnt = Math.max(0, Math.round(Number(row.levels[lvl]?.[type]) || 0));
        const unitPts = resolveMatrixCellUnitPoints(row, lvl, type, pointsPerType, tfCountMode);
        const pts = cnt * unitPts;
        unitCounts[type][lvl] = cnt;
        unitTotalByLevel[lvl] += cnt;
        unitPoints += pts;

        group.counts[type][lvl] += cnt;
        group.totalByLevel[lvl] += cnt;
        group.chapterPoints += pts;

        totalCountByTypeLevel[type][lvl] += cnt;
        totalPointsByTypeLevel[type][lvl] = Number(
          (totalPointsByTypeLevel[type][lvl] + pts).toFixed(2)
        );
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
        const ref = `C${a.questionNumberInPart}`;
        if (!questionRefs[a.type][mappedLvl].includes(ref)) {
          questionRefs[a.type][mappedLvl].push(ref);
        }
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
      totalByLevel: unitTotalByLevel,
      unitPoints: Number(unitPoints.toFixed(2)),
      unitPointsPct: 0,
      questionRefs,
    });
  }

  grandPoints = Number(grandPoints.toFixed(2));

  for (const g of orderedGroups) {
    g.chapterPoints = Number(g.chapterPoints.toFixed(2));
    g.chapterPointsPct =
      grandPoints > 0 ? Number(((g.chapterPoints / grandPoints) * 100).toFixed(1)) : 0;
    for (const u of g.units) {
      u.unitPointsPct =
        grandPoints > 0 ? Number(((u.unitPoints / grandPoints) * 100).toFixed(1)) : 0;
    }
  }

  const partPointsPct: Record<QuestionType, number> = {
    mcq: 0,
    true_false: 0,
    short_answer: 0,
    essay: 0,
  };
  for (const type of QUESTION_TYPES) {
    const pPts = LEVELS_3.reduce((s, l) => s + totalPointsByTypeLevel[type][l], 0);
    partPointsPct[type] =
      grandPoints > 0 ? Number(((pPts / grandPoints) * 100).toFixed(1)) : 0;
  }

  const levelPointsPct: Record<'NB' | 'TH' | 'VD', number> = {
    NB: grandPoints > 0 ? Number(((totalPointsByLevel.NB / grandPoints) * 100).toFixed(1)) : 0,
    TH: grandPoints > 0 ? Number(((totalPointsByLevel.TH / grandPoints) * 100).toFixed(1)) : 0,
    VD: grandPoints > 0 ? Number(((totalPointsByLevel.VD / grandPoints) * 100).toFixed(1)) : 0,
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


