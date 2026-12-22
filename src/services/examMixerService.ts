import { ExamConfig, MixedExamVariant, Question, QuestionType } from '../types/math';
import { seededRandom, shuffleArray } from './storageService';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export interface MoetExamSectionItem {
  question: Question;
  partNumber: number; // 1-based numbering within this section
  globalIndex: number; // 0-based index in the input array
}

export interface MoetExamSection {
  type: QuestionType;
  roman: 'I' | 'II' | 'III' | 'IV';
  shortLabel: string;
  title: string;
  instruction: string;
  fullHeading: string;
  items: MoetExamSectionItem[];
}

const MOET_SECTION_DEFS: ReadonlyArray<{
  type: QuestionType;
  roman: 'I' | 'II' | 'III' | 'IV';
  shortLabel: string;
  title: string;
  buildInstruction: (count: number) => string;
}> = [
  {
    type: 'mcq',
    roman: 'I',
    shortLabel: 'Phần I',
    title: 'PHẦN I. Câu trắc nghiệm nhiều phương án lựa chọn.',
    buildInstruction: (count) =>
      `Thí sinh trả lời từ câu 1 đến câu ${count}. Mỗi câu hỏi thí sinh chỉ chọn một phương án.`,
  },
  {
    type: 'true_false',
    roman: 'II',
    shortLabel: 'Phần II',
    title: 'PHẦN II. Câu trắc nghiệm đúng sai.',
    buildInstruction: (count) =>
      `Thí sinh trả lời từ câu 1 đến câu ${count}. Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.`,
  },
  {
    type: 'short_answer',
    roman: 'III',
    shortLabel: 'Phần III',
    title: 'PHẦN III. Câu trắc nghiệm trả lời ngắn.',
    buildInstruction: (count) => `Thí sinh trả lời từ câu 1 đến câu ${count}.`,
  },
  {
    type: 'essay',
    roman: 'IV',
    shortLabel: 'Phần IV',
    title: 'PHẦN IV. Tự luận.',
    buildInstruction: (count) =>
      `Thí sinh trình bày lời giải chi tiết từ câu 1 đến câu ${count}.`,
  },
];

/**
 * Groups an exam's questions into ordered GDPT 2018 MoET sections (Parts I–IV),
 * omitting empty sections and restarting numbering from Câu 1 inside each part.
 */
export function groupExamQuestionsByMoetParts(questions: Question[]): MoetExamSection[] {
  const indexed = questions.map((question, globalIndex) => ({ question, globalIndex }));
  const sections: MoetExamSection[] = [];

  for (const def of MOET_SECTION_DEFS) {
    const matched = indexed.filter((entry) => entry.question.type === def.type);
    if (matched.length === 0) continue;
    const instruction = def.buildInstruction(matched.length);
    sections.push({
      type: def.type,
      roman: def.roman,
      shortLabel: def.shortLabel,
      title: def.title,
      instruction,
      fullHeading: `${def.title} ${instruction}`,
      items: matched.map((entry, idx) => ({
        question: entry.question,
        partNumber: idx + 1,
        globalIndex: entry.globalIndex,
      })),
    });
  }

  return sections;
}

export function sanitizeExamCodeToken(raw: string): string {
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 15);
}

/**
 * Generates an ordered, deduplicated list of exam variant codes (e.g., ['101', '102', '103', '104']).
 */
export function generateVariantCodeList(
  variantCount: number,
  startCodeInput = '101',
  customCodesCsv = ''
): string[] {
  const safeCount = Math.max(1, Math.min(20, Math.floor(variantCount) || 1));

  if (customCodesCsv.trim()) {
    const parsed = Array.from(
      new Set(
        customCodesCsv
          .split(/[\s,;]+/)
          .map(sanitizeExamCodeToken)
          .filter(Boolean)
      )
    ).slice(0, 20);
    if (parsed.length > 0) {
      return parsed;
    }
  }

  const cleanStart = sanitizeExamCodeToken(startCodeInput) || '101';
  const codes: string[] = [];
  const seen = new Set<string>();

  const trailingDigitsMatch = cleanStart.match(/^(.*?)(\d+)$/);
  if (trailingDigitsMatch) {
    const prefix = trailingDigitsMatch[1];
    const startNumStr = trailingDigitsMatch[2];
    const width = startNumStr.length;
    let num = parseInt(startNumStr, 10);
    while (codes.length < safeCount) {
      const candidate = `${prefix}${String(num).padStart(width, '0')}`.slice(0, 15);
      if (candidate && !seen.has(candidate)) {
        seen.add(candidate);
        codes.push(candidate);
      }
      num += 1;
    }
    return codes;
  }

  for (let i = 0; i < safeCount; i += 1) {
    const candidate = (i === 0 ? cleanStart : `${cleanStart}_${i + 1}`).slice(0, 15);
    if (!seen.has(candidate)) {
      seen.add(candidate);
      codes.push(candidate);
    }
  }
  return codes;
}

/**
 * Deterministically draws & shuffles a single exam variant from a source pool of questions.
 * Keeps MCQ correctOptionIndex and True/False statement truth values accurately aligned after shuffling.
 */
export function buildVariantFromSourcePool(
  sourceQuestions: Question[],
  config: Pick<
    ExamConfig,
    | 'examCode'
    | 'mcqCount'
    | 'mcqPoints'
    | 'tfCount'
    | 'tfPoints'
    | 'shortCount'
    | 'shortPoints'
    | 'essayCount'
    | 'essayPoints'
    | 'hasVariablePoints'
    | 'shuffleQuestions'
    | 'shuffleOptions'
  >
): Question[] {
  const rng = seededRandom(config.examCode || '101');

  const pickByType = (type: Question['type'], requestedCount: number): Question[] => {
    const safeCount = Math.max(0, Math.floor(requestedCount || 0));
    if (safeCount === 0) return [];
    const pool = sourceQuestions.filter((q) => q.type === type);
    const shouldShuffleType = config.shuffleQuestions && !(type === 'essay' && config.hasVariablePoints);
    const ordered = shouldShuffleType ? shuffleArray(pool, rng) : [...pool];
    return ordered.slice(0, safeCount);
  };

  const mcqPicked = pickByType('mcq', config.mcqCount);
  const tfPicked = pickByType('true_false', config.tfCount);
  const shortPicked = pickByType('short_answer', config.shortCount);
  const essayPicked = pickByType('essay', config.essayCount);

  const selected = [...mcqPicked, ...tfPicked, ...shortPicked, ...essayPicked];

  return selected.map((q) => {
    if (q.type === 'mcq' && Array.isArray(q.options) && q.options.length > 0) {
      const safeCorrectIdx =
        typeof q.correctOptionIndex === 'number' &&
        q.correctOptionIndex >= 0 &&
        q.correctOptionIndex < q.options.length
          ? q.correctOptionIndex
          : 0;

      const entries = q.options.map((rawOpt, idx) => ({
        body: String(rawOpt || '')
          .replace(/^[A-D]\s*[.):-]\s*/i, '')
          .trim(),
        isCorrect: idx === safeCorrectIdx,
      }));

      const finalEntries =
        config.shuffleOptions && entries.length > 1 ? shuffleArray(entries, rng) : entries;

      const newCorrectIdx = finalEntries.findIndex((e) => e.isCorrect);

      return {
        ...q,
        options: finalEntries.map(
          (entry, idx) =>
            `${OPTION_LABELS[idx] || String.fromCharCode(65 + idx)}. ${entry.body || '...'}`
        ),
        correctOptionIndex: newCorrectIdx >= 0 ? newCorrectIdx : 0,
      };
    }

    if (q.type === 'true_false' && Array.isArray(q.tfStatements) && q.tfStatements.length > 0) {
      const cleaned = q.tfStatements.map((stmt, sIdx) => ({
        ...stmt,
        id: stmt.id || `s${sIdx + 1}`,
        statement: String(stmt.statement || '')
          .replace(/^[a-d]\s*[).:-]\s*/i, '')
          .trim(),
      }));

      const finalStmts =
        config.shuffleOptions && cleaned.length > 1 ? shuffleArray(cleaned, rng) : cleaned;

      return {
        ...q,
        tfStatements: finalStmts,
      };
    }

    return { ...q };
  });
}

/**
 * Generates an entire multi-variant exam set (e.g., Mã đề 101, 102, 103, 104) from a study guide pool.
 */
export function generateMixedExamSet(
  sourceQuestions: Question[],
  baseConfig: ExamConfig,
  variantCodes: string[]
): MixedExamVariant[] {
  const safeCodes =
    variantCodes.length > 0 ? variantCodes : [sanitizeExamCodeToken(baseConfig.examCode) || '101'];

  return safeCodes.map((code) => {
    const variantQuestions = buildVariantFromSourcePool(sourceQuestions, {
      ...baseConfig,
      examCode: code,
    });
    const mcqCount = variantQuestions.filter((q) => q.type === 'mcq').length;
    const tfCount = variantQuestions.filter((q) => q.type === 'true_false').length;
    const shortCount = variantQuestions.filter((q) => q.type === 'short_answer').length;
    const essayQuestions = variantQuestions.filter((q) => q.type === 'essay');
    const essayCount = essayQuestions.length;
    const essayTotalScore = baseConfig.hasVariablePoints
      ? essayQuestions.reduce((sum, q) => sum + (q.defaultPoints ?? baseConfig.essayPoints), 0)
      : essayCount * baseConfig.essayPoints;
    const totalScore = Number(
      (
        mcqCount * baseConfig.mcqPoints +
        tfCount * baseConfig.tfPoints +
        shortCount * baseConfig.shortPoints +
        essayTotalScore
      ).toFixed(2)
    );

    return {
      examCode: code,
      questions: variantQuestions,
      mcqCount,
      tfCount,
      shortCount,
      essayCount,
      totalScore,
    };
  });
}

export function pickRandomVariantCode(variantCodes: string[]): string {
  if (!variantCodes || variantCodes.length === 0) return '101';
  if (variantCodes.length === 1) return variantCodes[0];
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return variantCodes[buf[0] % variantCodes.length];
  }
  return variantCodes[Math.floor(Math.random() * variantCodes.length)];
}
