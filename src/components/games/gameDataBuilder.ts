import { TOAN_9_CHAPTERS } from '../../data/toan9Curriculum';
import { getMergedQuestionBank } from '../../services/questionBankStore';
import { Question } from '../../types/math';

export type GameTopicId =
  | 'all'
  | 'term_1'
  | 'term_2'
  | 'topic_algebra'
  | 'topic_geometry'
  | 'topic_stats_prob'
  | 'chuong-1'
  | 'chuong-2'
  | 'chuong-3'
  | 'chuong-4'
  | 'chuong-5'
  | 'chuong-6'
  | 'chuong-7'
  | 'chuong-8'
  | 'chuong-9'
  | 'chuong-10';

export interface GameTopicMeta {
  id: GameTopicId;
  label: string;
  shortLabel: string;
  group: 'overview' | 'theme' | 'chapter';
  chapterIds: string[];
}

export const GAME_TOPICS: GameTopicMeta[] = [
  {
    id: 'all',
    label: 'Tổng hợp cả năm Toán 9',
    shortLabel: 'Tất cả chương',
    group: 'overview',
    chapterIds: [
      'chuong-1',
      'chuong-2',
      'chuong-3',
      'chuong-4',
      'chuong-5',
      'chuong-6',
      'chuong-7',
      'chuong-8',
      'chuong-9',
      'chuong-10',
    ],
  },
  {
    id: 'term_1',
    label: 'Học kỳ I (Chương I – V)',
    shortLabel: 'Học kỳ I',
    group: 'overview',
    chapterIds: ['chuong-1', 'chuong-2', 'chuong-3', 'chuong-4', 'chuong-5'],
  },
  {
    id: 'term_2',
    label: 'Học kỳ II (Chương VI – X)',
    shortLabel: 'Học kỳ II',
    group: 'overview',
    chapterIds: ['chuong-6', 'chuong-7', 'chuong-8', 'chuong-9', 'chuong-10'],
  },
  {
    id: 'topic_algebra',
    label: 'Chủ đề Đại số, Căn thức & Hàm số',
    shortLabel: 'Đại số & Hàm số',
    group: 'theme',
    chapterIds: ['chuong-1', 'chuong-2', 'chuong-3', 'chuong-6'],
  },
  {
    id: 'topic_geometry',
    label: 'Chủ đề Hình học phẳng & Hình khối',
    shortLabel: 'Hình học & Khối',
    group: 'theme',
    chapterIds: ['chuong-4', 'chuong-5', 'chuong-9', 'chuong-10'],
  },
  {
    id: 'topic_stats_prob',
    label: 'Chủ đề Thống kê & Xác suất',
    shortLabel: 'Thống kê & Xác suất',
    group: 'theme',
    chapterIds: ['chuong-7', 'chuong-8'],
  },
  ...TOAN_9_CHAPTERS.filter((c) => c.term !== 'chuyende').map((c) => ({
    id: c.id as GameTopicId,
    label: `Chương ${c.number}: ${c.title}`,
    shortLabel: `Chương ${c.number}`,
    group: 'chapter' as const,
    chapterIds: [c.id],
  })),
];

export interface GameLessonMeta {
  id: string;
  chapterId: string;
  number: string;
  title: string;
  label: string;
  shortLabel: string;
}

export function getTopicMeta(topicId: GameTopicId): GameTopicMeta {
  return GAME_TOPICS.find((t) => t.id === topicId) || GAME_TOPICS[0];
}

const LUYEN_TAP_CHUNG_COVERED_LESSONS: Record<string, string[]> = {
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

function isChapterSummaryLesson(lessonId: string): boolean {
  return lessonId.startsWith('bai-cuoi-chuong') || lessonId === 'on-tap-cuoi-nam';
}

function doesLessonMatchFilter(
  candidateLessonId: string | undefined,
  targetLessonId: string
): boolean {
  if (!candidateLessonId) return false;
  if (candidateLessonId === targetLessonId) return true;
  const covered = LUYEN_TAP_CHUNG_COVERED_LESSONS[targetLessonId];
  return Boolean(covered && covered.includes(candidateLessonId));
}

function formatGameTagLabel(
  chapNumber: number | string,
  lesson: { id: string; number: number | string }
): string {
  if (isChapterSummaryLesson(lesson.id)) return `Ôn tập Ch.${chapNumber}`;
  if (lesson.id.startsWith('luyen-tap-chung')) return `LTC · Ch.${chapNumber}`;
  if (typeof lesson.number === 'number') return `Bài ${lesson.number} · Ch.${chapNumber}`;
  return `${lesson.number} · Ch.${chapNumber}`;
}

export function getChapterLessons(chapterId: string): GameLessonMeta[] {
  const chap = TOAN_9_CHAPTERS.find((c) => c.id === chapterId);
  if (!chap) return [];
  const seen = new Set<string>();
  const list: GameLessonMeta[] = [];
  for (const lesson of chap.lessons) {
    if (seen.has(lesson.id)) continue;
    seen.add(lesson.id);
    const isEnd = isChapterSummaryLesson(lesson.id);
    const isLtc = lesson.id.startsWith('luyen-tap-chung');
    const shortLabel = isEnd
      ? `Ôn tập Ch.${chap.number}`
      : isLtc
      ? `LTC Ch.${chap.number}`
      : typeof lesson.number === 'number'
      ? `Bài ${lesson.number}`
      : String(lesson.number);
    const label =
      typeof lesson.number === 'number' ? `Bài ${lesson.number}: ${lesson.title}` : lesson.title;
    list.push({
      id: lesson.id,
      chapterId: chap.id,
      number: String(lesson.number),
      title: lesson.title,
      label,
      shortLabel,
    });
  }
  return list;
}

export function getScopeDisplayInfo(
  topicId: GameTopicId,
  lessonId?: string | null
): { label: string; shortLabel: string } {
  const topicMeta = getTopicMeta(topicId);
  if (!lessonId || topicMeta.group !== 'chapter') {
    return { label: topicMeta.label, shortLabel: topicMeta.shortLabel };
  }
  const lesson = getChapterLessons(topicId).find((l) => l.id === lessonId);
  if (!lesson) {
    return { label: topicMeta.label, shortLabel: topicMeta.shortLabel };
  }
  return {
    label: `${topicMeta.shortLabel} · ${lesson.label}`,
    shortLabel: `${lesson.shortLabel} (${topicMeta.shortLabel})`,
  };
}

function matchesLessonByKeywords(text: string, lessonId: string): boolean {
  if (isChapterSummaryLesson(lessonId)) return true;
  const covered = LUYEN_TAP_CHUNG_COVERED_LESSONS[lessonId];
  if (covered) {
    return covered.some((id) => matchesLessonByKeywords(text, id));
  }
  const lower = text.toLowerCase();
  switch (lessonId) {
    case 'bai-1':
      return /khái niệm|ax \+ by|cặp số|nghiệm của phương trình/.test(lower);
    case 'bai-2':
      return /thế|cộng đại số|giải hệ|vô nghiệm|vô số nghiệm/.test(lower);
    case 'bai-3':
      return /lập hệ|năng suất|vận tốc|dòng nước|tỉ số|thực tế/.test(lower);
    case 'bai-4':
      return /phương trình tích|chứa ẩn ở mẫu|đkxđ/.test(lower);
    case 'bai-5':
      return /bất đẳng thức|bắc cầu|cộng|nhân hai vế/.test(lower);
    case 'bai-6':
      return /bất phương trình|ax \+ b|nghiệm của bất/.test(lower);
    case 'bai-7':
      return /căn bậc hai|căn thức bậc hai|xác định/.test(lower);
    case 'bai-8':
      return /khai căn|phép nhân|phép chia|\\sqrt\{a\}^2/.test(lower);
    case 'bai-9':
      return /đưa thừa số|trục căn|rút gọn/.test(lower);
    case 'bai-10':
      return /căn bậc ba|\\sqrt\[3\]/.test(lower);
    case 'bai-11':
      return /tỉ số lượng giác|\\sin|\\cos|\\tan|\\cot|góc phụ/.test(lower);
    case 'bai-12':
      return /hệ thức giữa cạnh và góc|giải tam giác vuông|chiều cao|bóng/.test(lower);
    case 'bai-13':
      return /mở đầu về đường tròn|tâm đối xứng|trục đối xứng/.test(lower);
    case 'bai-14':
      return /cung và dây|góc ở tâm|cung lớn|cung nhỏ/.test(lower);
    case 'bai-15':
      return /độ dài cung|hình quạt|hình vành khuyên/.test(lower);
    case 'bai-16':
      return /tiếp tuyến|cắt nhau|vị trí tương đối của đường thẳng/.test(lower);
    case 'bai-17':
      return /hai đường tròn|tiếp xúc ngoài|tiếp xúc trong|đồng tâm/.test(lower);
    case 'bai-18':
      return /y = ax\^2|parabol|bề lõm/.test(lower);
    case 'bai-19':
      return /phương trình bậc hai|biệt thức|\\Delta|công thức nghiệm/.test(lower);
    case 'bai-20':
      return /vi-ét|viète|x_1 \+ x_2|x_1x_2|nhẩm nghiệm/.test(lower);
    case 'bai-21':
      return /lập phương trình bậc hai|ca nô|mảnh vườn|công việc/.test(lower);
    case 'bai-22':
      return /bảng tần số|tần số tương đối|biểu đồ cột/.test(lower);
    case 'bai-23':
      return /hình quạt tròn|biểu đồ đoạn thẳng/.test(lower);
    case 'bai-24':
      return /ghép nhóm|tần số ghép|độ dài nhóm/.test(lower);
    case 'bai-25':
      return /phép thử|không gian mẫu|\\omega/.test(lower);
    case 'bai-26':
      return /xác suất|đồng khả năng|p\(a\)/.test(lower);
    case 'bai-27':
      return /góc nội tiếp|góc ở tâm cùng chắn/.test(lower);
    case 'bai-28':
      return /ngoại tiếp tam giác|nội tiếp tam giác|tam giác đều/.test(lower);
    case 'bai-29':
      return /tứ giác nội tiếp|tổng hai góc đối/.test(lower);
    case 'bai-30':
      return /đa giác đều|lục giác|bát giác|phép quay/.test(lower);
    case 'bai-31':
      return /hình trụ|hình nón|đường sinh|diện tích xung quanh/.test(lower);
    case 'bai-32':
      return /hình cầu|mặt cầu|4\\pi r\^2/.test(lower);
    default:
      return true;
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface SpeedQuizItem {
  id: string;
  chapterLabel: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function buildSpeedQuizPool(topicId: GameTopicId, lessonId?: string | null): SpeedQuizItem[] {
  const meta = getTopicMeta(topicId);
  const allowed = new Set(meta.chapterIds);

  const chapterMap = new Map<string, string>();
  const lessonLabelMap = new Map<string, string>();
  TOAN_9_CHAPTERS.forEach((c) => {
    chapterMap.set(c.id, `Chương ${c.number}`);
    c.lessons.forEach((l) => {
      lessonLabelMap.set(l.id, formatGameTagLabel(c.number, l));
    });
  });

  const toQuizItem = (q: Question): SpeedQuizItem => ({
    id: q.id,
    chapterLabel:
      (q.lessonId && lessonLabelMap.get(q.lessonId)) || chapterMap.get(q.chapterId) || 'Toán 9',
    prompt: q.prompt,
    options: q.options || [],
    correctIndex: q.correctOptionIndex ?? 0,
    explanation: q.explanation,
  });

  const bank = getMergedQuestionBank().filter(
    (q) => q.type === 'mcq' && q.options && q.options.length === 4 && allowed.has(q.chapterId)
  );

  const extraInChapter = EXTRA_SPEED_QUESTIONS.filter((q) => allowed.has(q.chapterId));
  const mapExtra = (q: (typeof EXTRA_SPEED_QUESTIONS)[number]): SpeedQuizItem => ({
    id: q.id,
    chapterLabel:
      (q.lessonId && lessonLabelMap.get(q.lessonId)) || chapterMap.get(q.chapterId) || 'Toán 9',
    prompt: q.prompt,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  });

  if (lessonId && meta.group === 'chapter' && !isChapterSummaryLesson(lessonId)) {
    const exactBank = bank.filter(
      (q) =>
        doesLessonMatchFilter(q.lessonId, lessonId) ||
        (!q.lessonId && matchesLessonByKeywords(`${q.prompt} ${q.explanation}`, lessonId))
    );
    const exactExtra = extraInChapter.filter((q) => doesLessonMatchFilter(q.lessonId, lessonId));
    const primary = shuffle([...exactBank.map(toQuizItem), ...exactExtra.map(mapExtra)]);
    if (primary.length >= 6) return primary;

    const primaryIds = new Set(primary.map((item) => item.id));
    const chapterTopUp = shuffle([
      ...bank.filter((q) => !primaryIds.has(q.id)).map(toQuizItem),
      ...extraInChapter.filter((q) => !primaryIds.has(q.id)).map(mapExtra),
    ]);
    return [...primary, ...chapterTopUp.slice(0, Math.max(0, 8 - primary.length))];
  }

  const combined = [...bank.map(toQuizItem), ...extraInChapter.map(mapExtra)];
  if (combined.length >= 6) return shuffle(combined);

  const fallback = getMergedQuestionBank()
    .filter((q) => q.type === 'mcq' && q.options && q.options.length === 4 && !allowed.has(q.chapterId))
    .map(toQuizItem);
  return shuffle([...combined, ...fallback.slice(0, 10 - combined.length)]);
}

export interface MemoryPair {
  id: string;
  chapterId: string;
  lessonId?: string;
  chapterLabel: string;
  leftText: string;
  rightMath: string;
  rightIsRawMath: boolean;
}

export function buildMemoryPairs(
  topicId: GameTopicId,
  pairCount: number,
  lessonId?: string | null
): MemoryPair[] {
  const meta = getTopicMeta(topicId);
  const allowed = new Set(meta.chapterIds);

  const extractedLesson: MemoryPair[] = [];
  const extractedChapter: MemoryPair[] = [];
  const filterByLesson = Boolean(lessonId && meta.group === 'chapter' && !isChapterSummaryLesson(lessonId));

  TOAN_9_CHAPTERS.forEach((chap) => {
    if (!allowed.has(chap.id)) return;
    chap.lessons.forEach((lesson) => {
      lesson.keyFormulas.forEach((kf, idx) => {
        if (kf.name.length <= 58 && kf.formula.length <= 95) {
          const item: MemoryPair = {
            id: `${chap.id}-${lesson.id}-f${idx}`,
            chapterId: chap.id,
            lessonId: lesson.id,
            chapterLabel: isChapterSummaryLesson(lesson.id)
              ? `Chương ${chap.number}`
              : formatGameTagLabel(chap.number, lesson),
            leftText: kf.name,
            rightMath: kf.formula,
            rightIsRawMath: true,
          };
          if (filterByLesson && doesLessonMatchFilter(lesson.id, lessonId!)) {
            extractedLesson.push(item);
          } else {
            extractedChapter.push(item);
          }
        }
      });
    });
  });

  const curatedLesson = filterByLesson
    ? CURATED_MEMORY_PAIRS.filter(
        (p) => allowed.has(p.chapterId) && doesLessonMatchFilter(p.lessonId, lessonId!)
      )
    : [];
  const curatedChapter = CURATED_MEMORY_PAIRS.filter(
    (p) => allowed.has(p.chapterId) && (!filterByLesson || !doesLessonMatchFilter(p.lessonId, lessonId!))
  );

  const dedupe = (items: MemoryPair[], seen: Set<string>): MemoryPair[] => {
    const out: MemoryPair[] = [];
    for (const item of items) {
      const key = item.leftText.toLowerCase().trim();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(item);
      }
    }
    return out;
  };

  const seen = new Set<string>();
  const primaryPool = shuffle(dedupe([...curatedLesson, ...extractedLesson], seen));
  const secondaryPool = shuffle(dedupe([...curatedChapter, ...extractedChapter], seen));
  let pool = [...primaryPool, ...secondaryPool];

  if (pool.length < pairCount) {
    const extra = shuffle(dedupe(CURATED_MEMORY_PAIRS.filter((p) => !allowed.has(p.chapterId)), seen));
    pool = [...pool, ...extra];
  }
  return pool.slice(0, pairCount);
}

export interface TrueFalseCardItem {
  id: string;
  chapterId: string;
  lessonId?: string;
  chapterLabel: string;
  context?: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
}

export function buildTrueFalsePool(topicId: GameTopicId, lessonId?: string | null): TrueFalseCardItem[] {
  const meta = getTopicMeta(topicId);
  const allowed = new Set(meta.chapterIds);
  const chapterMap = new Map<string, string>();
  const lessonLabelMap = new Map<string, string>();
  TOAN_9_CHAPTERS.forEach((c) => {
    chapterMap.set(c.id, `Chương ${c.number}`);
    c.lessons.forEach((l) => {
      lessonLabelMap.set(l.id, formatGameTagLabel(c.number, l));
    });
  });

  const filterByLesson = Boolean(lessonId && meta.group === 'chapter' && !isChapterSummaryLesson(lessonId));

  const primaryBank: TrueFalseCardItem[] = [];
  const secondaryBank: TrueFalseCardItem[] = [];
  getMergedQuestionBank()
    .filter((q) => q.type === 'true_false' && q.tfStatements && allowed.has(q.chapterId))
    .forEach((q) => {
      const isLessonMatch =
        filterByLesson &&
        (doesLessonMatchFilter(q.lessonId, lessonId!) ||
          (!q.lessonId && matchesLessonByKeywords(`${q.prompt} ${q.explanation}`, lessonId!)));
      q.tfStatements?.forEach((st) => {
        const card: TrueFalseCardItem = {
          id: `${q.id}-${st.id}`,
          chapterId: q.chapterId,
          lessonId: q.lessonId,
          chapterLabel:
            (q.lessonId && lessonLabelMap.get(q.lessonId)) || chapterMap.get(q.chapterId) || 'Toán 9',
          context: q.prompt,
          statement: st.statement,
          isTrue: st.isCorrect,
          explanation: st.explanation || q.explanation,
        };
        if (isLessonMatch) primaryBank.push(card);
        else secondaryBank.push(card);
      });
    });

  const primaryCurated = filterByLesson
    ? CURATED_TF_CARDS.filter(
        (c) => allowed.has(c.chapterId) && doesLessonMatchFilter(c.lessonId, lessonId!)
      )
    : [];
  const secondaryCurated = CURATED_TF_CARDS.filter(
    (c) => allowed.has(c.chapterId) && (!filterByLesson || !doesLessonMatchFilter(c.lessonId, lessonId!))
  );

  if (filterByLesson) {
    const primary = shuffle([...primaryCurated, ...primaryBank]);
    if (primary.length >= 6) return primary;
    const chapterRest = shuffle([...secondaryCurated, ...secondaryBank]);
    const combined = [...primary, ...chapterRest.slice(0, Math.max(0, 10 - primary.length))];
    if (combined.length >= 8) return combined;
    const extra = shuffle(CURATED_TF_CARDS.filter((c) => !allowed.has(c.chapterId)));
    return [...combined, ...extra.slice(0, 10 - combined.length)];
  }

  const combined = shuffle([...secondaryCurated, ...secondaryBank]);
  if (combined.length >= 8) return combined;

  const extra = shuffle(CURATED_TF_CARDS.filter((c) => !allowed.has(c.chapterId)));
  return [...combined, ...extra.slice(0, 12 - combined.length)];
}

// Curated rapid MCQ extras tagged by Toán 9 chapterId + lessonId
const EXTRA_SPEED_QUESTIONS: Array<{
  id: string;
  chapterId: string;
  lessonId?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}> = [
  {
    id: 'ex9-c1-1',
    chapterId: 'chuong-1',
    lessonId: 'bai-1',
    prompt: 'Phương trình nào sau đây là phương trình bậc nhất hai ẩn?',
    options: ['$2x - 3y = 5$', '$x^2 + y = 1$', '$0x + 0y = 4$', '$xy + 2 = 0$'],
    correctIndex: 0,
    explanation: 'Phương trình bậc nhất hai ẩn có dạng $ax + by = c$ với $a \\ne 0$ hoặc $b \\ne 0$.',
  },
  {
    id: 'ex9-c1-2',
    chapterId: 'chuong-1',
    lessonId: 'bai-2',
    prompt: 'Nghiệm của hệ phương trình $\\begin{cases} x + y = 7 \\\\ x - y = 1 \\end{cases}$ là:',
    options: ['$(4; 3)$', '$(3; 4)$', '$(5; 2)$', '$(2; 5)$'],
    correctIndex: 0,
    explanation: 'Cộng theo vế: $2x = 8 \\Rightarrow x = 4,\\ y = 3$.',
  },
  {
    id: 'ex9-c2-1',
    chapterId: 'chuong-2',
    lessonId: 'bai-4',
    prompt: 'Tổng các nghiệm của phương trình $(x - 3)(2x + 4) = 0$ bằng:',
    options: ['$1$', '$5$', '$-1$', '$6$'],
    correctIndex: 0,
    explanation: 'Nghiệm của phương trình là $x = 3$ và $x = -2$, tổng bằng $3 + (-2) = 1$.',
  },
  {
    id: 'ex9-c2-2',
    chapterId: 'chuong-2',
    lessonId: 'bai-6',
    prompt: 'Nghiệm của bất phương trình $-3x + 9 \\ge 0$ là:',
    options: ['$x \\le 3$', '$x \\ge 3$', '$x \\le -3$', '$x > 3$'],
    correctIndex: 0,
    explanation: '$-3x \\ge -9 \\Leftrightarrow x \\le 3$ (đổi chiều khi chia cho $-3 < 0$).',
  },
  {
    id: 'ex9-c3-1',
    chapterId: 'chuong-3',
    lessonId: 'bai-7',
    prompt: 'Điều kiện xác định của biểu thức $\\sqrt{x - 4}$ là:',
    options: ['$x \\ge 4$', '$x > 4$', '$x \\le 4$', '$x \\ne 4$'],
    correctIndex: 0,
    explanation: 'Biểu thức dưới dấu căn bậc hai không âm: $x - 4 \\ge 0 \\Leftrightarrow x \\ge 4$.',
  },
  {
    id: 'ex9-c3-2',
    chapterId: 'chuong-3',
    lessonId: 'bai-10',
    prompt: 'Giá trị của $\\sqrt[3]{-64}$ bằng:',
    options: ['$-4$', '$4$', '$-8$', 'Không tồn tại'],
    correctIndex: 0,
    explanation: 'Vì $(-4)^3 = -64$ nên $\\sqrt[3]{-64} = -4$.',
  },
  {
    id: 'ex9-c4-1',
    chapterId: 'chuong-4',
    lessonId: 'bai-11',
    prompt: 'Biết $\\sin 35^\\circ = \\cos \\alpha$ ($0^\\circ < \\alpha < 90^\\circ$). Số đo $\\alpha$ bằng:',
    options: ['$55^\\circ$', '$35^\\circ$', '$65^\\circ$', '$45^\\circ$'],
    correctIndex: 0,
    explanation: 'Hai góc phụ nhau có sin góc này bằng côsin góc kia: $\\alpha = 90^\\circ - 35^\\circ = 55^\\circ$.',
  },
  {
    id: 'ex9-c5-1',
    chapterId: 'chuong-5',
    lessonId: 'bai-15',
    prompt: 'Diện tích hình quạt tròn bán kính $6\\text{ cm}$, cung $60^\\circ$ là:',
    options: ['$6\\pi\\text{ cm}^2$', '$12\\pi\\text{ cm}^2$', '$36\\pi\\text{ cm}^2$', '$3\\pi\\text{ cm}^2$'],
    correctIndex: 0,
    explanation: '$S_q = \\frac{\\pi R^2 n}{360} = \\frac{\\pi \\cdot 36 \\cdot 60}{360} = 6\\pi\\text{ cm}^2$.',
  },
  {
    id: 'ex9-c6-1',
    chapterId: 'chuong-6',
    lessonId: 'bai-20',
    prompt: 'Phương trình $2x^2 - 5x + 3 = 0$ có tích hai nghiệm $x_1 x_2$ bằng:',
    options: ['$\\frac{3}{2}$', '$\\frac{5}{2}$', '$-\\frac{3}{2}$', '$3$'],
    correctIndex: 0,
    explanation: 'Theo định lí Viète: $x_1 x_2 = \\frac{c}{a} = \\frac{3}{2}$.',
  },
  {
    id: 'ex9-c7-1',
    chapterId: 'chuong-7',
    lessonId: 'bai-22',
    prompt: 'Tần số tương đối của giá trị xuất hiện $12$ lần trong mẫu cỡ $N = 60$ là:',
    options: ['$20\\%$', '$12\\%$', '$25\\%$', '$5\\%$'],
    correctIndex: 0,
    explanation: '$f = \\frac{12}{60} \\cdot 100\\% = 20\\%$.',
  },
  {
    id: 'ex9-c8-1',
    chapterId: 'chuong-8',
    lessonId: 'bai-26',
    prompt: 'Gieo một xúc xắc cân đối một lần. Xác suất để được mặt có số chấm nhỏ hơn $3$ là:',
    options: ['$\\frac{1}{3}$', '$\\frac{1}{2}$', '$\\frac{1}{6}$', '$\\frac{2}{3}$'],
    correctIndex: 0,
    explanation: 'Có $2$ kết quả thuận lợi là $1$ và $2$ trong $6$ kết quả nên $P = \\frac{2}{6} = \\frac{1}{3}$.',
  },
  {
    id: 'ex9-c9-1',
    chapterId: 'chuong-9',
    lessonId: 'bai-29',
    prompt: 'Tứ giác $ABCD$ nội tiếp có $\\widehat{B} = 112^\\circ$. Số đo góc đối $\\widehat{D}$ là:',
    options: ['$68^\\circ$', '$112^\\circ$', '$78^\\circ$', '$22^\\circ$'],
    correctIndex: 0,
    explanation: '$\\widehat{D} = 180^\\circ - 112^\\circ = 68^\\circ$.',
  },
  {
    id: 'ex9-c10-1',
    chapterId: 'chuong-10',
    lessonId: 'bai-32',
    prompt: 'Diện tích mặt cầu có bán kính $R = 3\\text{ cm}$ là:',
    options: ['$36\\pi\\text{ cm}^2$', '$12\\pi\\text{ cm}^2$', '$18\\pi\\text{ cm}^2$', '$9\\pi\\text{ cm}^2$'],
    correctIndex: 0,
    explanation: '$S = 4\\pi R^2 = 4\\pi \\cdot 9 = 36\\pi\\text{ cm}^2$.',
  },
];

// Curated Formula/Concept Memory Pairs covering all 10 Toán 9 chapters
const CURATED_MEMORY_PAIRS: MemoryPair[] = [
  { id: 'mp9-1a', chapterId: 'chuong-1', lessonId: 'bai-1', chapterLabel: 'Bài 1 · Ch.I', leftText: 'Phương trình bậc nhất hai ẩn', rightMath: 'ax + by = c \\ (a \\ne 0 \\text{ hoặc } b \\ne 0)', rightIsRawMath: true },
  { id: 'mp9-1b', chapterId: 'chuong-1', lessonId: 'bai-2', chapterLabel: 'Bài 2 · Ch.I', leftText: 'Hai phương pháp giải hệ bậc nhất hai ẩn', rightMath: '\\text{Thế & Cộng đại số}', rightIsRawMath: true },
  { id: 'mp9-2a', chapterId: 'chuong-2', lessonId: 'bai-4', chapterLabel: 'Bài 4 · Ch.II', leftText: 'Phương trình tích A(x)·B(x) = 0', rightMath: 'A(x) = 0 \\text{ hoặc } B(x) = 0', rightIsRawMath: true },
  { id: 'mp9-2b', chapterId: 'chuong-2', lessonId: 'bai-5', chapterLabel: 'Bài 5 · Ch.II', leftText: 'Nhân hai vế BĐT với số âm c < 0', rightMath: 'a < b \\Rightarrow ac > bc', rightIsRawMath: true },
  { id: 'mp9-3a', chapterId: 'chuong-3', lessonId: 'bai-7', chapterLabel: 'Bài 7 · Ch.III', leftText: 'Điều kiện xác định √A', rightMath: 'A \\ge 0', rightIsRawMath: true },
  { id: 'mp9-3b', chapterId: 'chuong-3', lessonId: 'bai-8', chapterLabel: 'Bài 8 · Ch.III', leftText: 'Hằng đẳng thức √(A²)', rightMath: '\\sqrt{A^2} = |A|', rightIsRawMath: true },
  { id: 'mp9-3c', chapterId: 'chuong-3', lessonId: 'bai-10', chapterLabel: 'Bài 10 · Ch.III', leftText: 'Căn bậc ba của A³', rightMath: '\\sqrt[3]{A^3} = A', rightIsRawMath: true },
  { id: 'mp9-4a', chapterId: 'chuong-4', lessonId: 'bai-11', chapterLabel: 'Bài 11 · Ch.IV', leftText: 'Tỉ số sin của góc nhọn α', rightMath: '\\sin\\alpha = \\frac{\\text{Cạnh đối}}{\\text{Cạnh huyền}}', rightIsRawMath: true },
  { id: 'mp9-4b', chapterId: 'chuong-4', lessonId: 'bai-11', chapterLabel: 'Bài 11 · Ch.IV', leftText: 'Tỉ số tan của góc nhọn α', rightMath: '\\tan\\alpha = \\frac{\\text{Cạnh đối}}{\\text{Cạnh kề}}', rightIsRawMath: true },
  { id: 'mp9-5a', chapterId: 'chuong-5', lessonId: 'bai-15', chapterLabel: 'Bài 15 · Ch.V', leftText: 'Độ dài cung n° bán kính R', rightMath: 'l = \\frac{\\pi R n}{180}', rightIsRawMath: true },
  { id: 'mp9-5b', chapterId: 'chuong-5', lessonId: 'bai-15', chapterLabel: 'Bài 15 · Ch.V', leftText: 'Diện tích hình quạt tròn n°', rightMath: 'S_q = \\frac{\\pi R^2 n}{360}', rightIsRawMath: true },
  { id: 'mp9-5c', chapterId: 'chuong-5', lessonId: 'bai-15', chapterLabel: 'Bài 15 · Ch.V', leftText: 'Diện tích hình vành khuyên (R > r)', rightMath: 'S_{vk} = \\pi(R^2 - r^2)', rightIsRawMath: true },
  { id: 'mp9-6a', chapterId: 'chuong-6', lessonId: 'bai-19', chapterLabel: 'Bài 19 · Ch.VI', leftText: 'Biệt thức Δ của ax² + bx + c = 0', rightMath: '\\Delta = b^2 - 4ac', rightIsRawMath: true },
  { id: 'mp9-6b', chapterId: 'chuong-6', lessonId: 'bai-20', chapterLabel: 'Bài 20 · Ch.VI', leftText: 'Định lí Viète: tổng và tích hai nghiệm', rightMath: 'x_1+x_2=-\\frac{b}{a},\\; x_1x_2=\\frac{c}{a}', rightIsRawMath: true },
  { id: 'mp9-7a', chapterId: 'chuong-7', lessonId: 'bai-22', chapterLabel: 'Bài 22 · Ch.VII', leftText: 'Tần số tương đối của giá trị thứ i', rightMath: 'f_i = \\frac{m_i}{N}\\cdot 100\\%', rightIsRawMath: true },
  { id: 'mp9-8a', chapterId: 'chuong-8', lessonId: 'bai-26', chapterLabel: 'Bài 26 · Ch.VIII', leftText: 'Xác suất của biến cố A', rightMath: 'P(A) = \\frac{n(A)}{n(\\Omega)}', rightIsRawMath: true },
  { id: 'mp9-9a', chapterId: 'chuong-9', lessonId: 'bai-28', chapterLabel: 'Bài 28 · Ch.IX', leftText: 'Bán kính ngoại tiếp tam giác đều cạnh a', rightMath: 'R = \\frac{a\\sqrt{3}}{3}', rightIsRawMath: true },
  { id: 'mp9-9b', chapterId: 'chuong-9', lessonId: 'bai-29', chapterLabel: 'Bài 29 · Ch.IX', leftText: 'Tứ giác ABCD nội tiếp đường tròn', rightMath: '\\widehat{A} + \\widehat{C} = 180^\\circ', rightIsRawMath: true },
  { id: 'mp9-10a', chapterId: 'chuong-10', lessonId: 'bai-31', chapterLabel: 'Bài 31 · Ch.X', leftText: 'Thể tích hình trụ bán kính r, cao h', rightMath: 'V = \\pi r^2 h', rightIsRawMath: true },
  { id: 'mp9-10b', chapterId: 'chuong-10', lessonId: 'bai-31', chapterLabel: 'Bài 31 · Ch.X', leftText: 'Thể tích hình nón bán kính r, cao h', rightMath: 'V = \\frac{1}{3}\\pi r^2 h', rightIsRawMath: true },
  { id: 'mp9-10c', chapterId: 'chuong-10', lessonId: 'bai-32', chapterLabel: 'Bài 32 · Ch.X', leftText: 'Thể tích hình cầu bán kính R', rightMath: 'V = \\frac{4}{3}\\pi R^3', rightIsRawMath: true },
];

// Curated rapid True/False statements across all 10 Toán 9 chapters
const CURATED_TF_CARDS: TrueFalseCardItem[] = [
  { id: 'tf9-c1-1', chapterId: 'chuong-1', lessonId: 'bai-1', chapterLabel: 'Bài 1 · Ch.I', statement: 'Mỗi nghiệm của phương trình $ax + by = c$ là một cặp số $(x_0; y_0)$ thỏa mãn $ax_0 + by_0 = c$.', isTrue: true, explanation: 'Đúng theo định nghĩa nghiệm của phương trình bậc nhất hai ẩn.' },
  { id: 'tf9-c2-1', chapterId: 'chuong-2', lessonId: 'bai-5', chapterLabel: 'Bài 5 · Ch.II', statement: 'Khi nhân cả hai vế của một bất đẳng thức với cùng một số âm thì bất đẳng thức giữ nguyên chiều.', isTrue: false, explanation: 'Nhân với số âm phải đổi chiều bất đẳng thức.' },
  { id: 'tf9-c3-1', chapterId: 'chuong-3', lessonId: 'bai-8', chapterLabel: 'Bài 8 · Ch.III', statement: 'Với mọi số thực $a$, ta luôn có $\\sqrt{a^2} = a$.', isTrue: false, explanation: 'Đúng phải là $\\sqrt{a^2} = |a|$ (bằng $-a$ khi $a < 0$).' },
  { id: 'tf9-c3-2', chapterId: 'chuong-3', lessonId: 'bai-10', chapterLabel: 'Bài 10 · Ch.III', statement: 'Mọi số thực đều có duy nhất một căn bậc ba.', isTrue: true, explanation: 'Khác căn bậc hai, số âm vẫn có căn bậc ba âm duy nhất.' },
  { id: 'tf9-c4-1', chapterId: 'chuong-4', lessonId: 'bai-11', chapterLabel: 'Bài 11 · Ch.IV', statement: 'Nếu $\\alpha + \\beta = 90^\\circ$ thì $\\sin\\alpha = \\cos\\beta$ và $\\tan\\alpha = \\cot\\beta$.', isTrue: true, explanation: 'Tính chất tỉ số lượng giác của hai góc phụ nhau.' },
  { id: 'tf9-c5-1', chapterId: 'chuong-5', lessonId: 'bai-16', chapterLabel: 'Bài 16 · Ch.V', statement: 'Nếu hai tiếp tuyến của một đường tròn cắt nhau tại một điểm thì điểm đó cách đều hai tiếp điểm.', isTrue: true, explanation: 'Định lí hai tiếp tuyến cắt nhau trong Chương V.' },
  { id: 'tf9-c5-2', chapterId: 'chuong-5', lessonId: 'bai-17', chapterLabel: 'Bài 17 · Ch.V', statement: 'Hai đường tròn $(O; 5)$ và $(O\'; 3)$ có $OO\' = 8$ thì cắt nhau tại hai điểm.', isTrue: false, explanation: 'Khi $OO\' = R + r = 8$, hai đường tròn tiếp xúc ngoài (có $1$ điểm chung).' },
  { id: 'tf9-c6-1', chapterId: 'chuong-6', lessonId: 'bai-18', chapterLabel: 'Bài 18 · Ch.VI', statement: 'Đồ thị hàm số $y = -3x^2$ nằm hoàn toàn phía dưới trục hoành và nhận $O(0; 0)$ làm điểm cao nhất.', isTrue: true, explanation: 'Vì $a = -3 < 0$ nên $y \\le 0$ với mọi $x$.' },
  { id: 'tf9-c6-2', chapterId: 'chuong-6', lessonId: 'bai-20', chapterLabel: 'Bài 20 · Ch.VI', statement: 'Phương trình $ax^2 + bx + c = 0$ ($a \\ne 0$) có $a + b + c = 0$ thì luôn có một nghiệm bằng $1$.', isTrue: true, explanation: 'Thay $x = 1$ vào phương trình ta được $a + b + c = 0$.' },
  { id: 'tf9-c7-1', chapterId: 'chuong-7', lessonId: 'bai-22', chapterLabel: 'Bài 22 · Ch.VII', statement: 'Tổng các tần số tương đối của tất cả các giá trị trong mẫu số liệu luôn bằng $100\\%$.', isTrue: true, explanation: 'Tổng số phần trăm của toàn bộ mẫu bằng $100\\%$.' },
  { id: 'tf9-c8-1', chapterId: 'chuong-8', lessonId: 'bai-26', chapterLabel: 'Bài 26 · Ch.VIII', statement: 'Gieo một đồng xu cân đối hai lần thì không gian mẫu có $2$ phần tử.', isTrue: false, explanation: 'Không gian mẫu gồm $\\{NN, NS, SN, SS\\}$ nên có $4$ phần tử.' },
  { id: 'tf9-c9-1', chapterId: 'chuong-9', lessonId: 'bai-27', chapterLabel: 'Bài 27 · Ch.IX', statement: 'Trong một đường tròn, số đo góc nội tiếp bằng một nửa số đo góc ở tâm cùng chắn một cung.', isTrue: true, explanation: 'Cả hai đều liên hệ qua $\\frac{1}{2}$ số đo cung bị chắn.' },
  { id: 'tf9-c9-2', chapterId: 'chuong-9', lessonId: 'bai-29', chapterLabel: 'Bài 29 · Ch.IX', statement: 'Mọi hình thoi đều nội tiếp được trong một đường tròn.', isTrue: false, explanation: 'Hình thoi chỉ nội tiếp được khi góc bằng $90^\\circ$ (trở thành hình vuông).' },
  { id: 'tf9-c10-1', chapterId: 'chuong-10', lessonId: 'bai-31', chapterLabel: 'Bài 31 · Ch.X', statement: 'Với cùng bán kính đáy và chiều cao, thể tích hình nón bằng $\\frac{1}{3}$ thể tích hình trụ.', isTrue: true, explanation: '$V_{\\text{nón}} = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3} V_{\\text{trụ}}$.' },
];
