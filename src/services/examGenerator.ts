import { preferDistinct42 } from '../data/questionsBank';
import type { ExamConfig, Question } from '../types/math';
import { getMergedQuestionBank } from './questionBankStore';
export { gradeExamSubmission, getExamScopeLabel } from './examGrading';
import { seededRandom, shuffleArray } from './storageService';

/**
 * Checks whether a 4-statement True/False question has a balanced 2 Đúng – 2 Sai distribution.
 */
function isBalancedTrueFalse(q: Question): boolean {
  if (q.type !== 'true_false' || !q.tfStatements || q.tfStatements.length < 4) return false;
  const trueCount = q.tfStatements.filter((s) => s.isCorrect).length;
  const falseCount = q.tfStatements.length - trueCount;
  if (q.tfStatements.length === 4) {
    return trueCount === 2 && falseCount === 2;
  }
  return trueCount >= 2 && falseCount >= 2;
}

/**
 * Selects a balanced 2 Đúng – 2 Sai set of 4 statements if a question provides >4 statements,
 * and shuffles their order deterministically when shuffleOptions is enabled so Đúng/Sai positions vary across exam codes.
 */
function prepareTrueFalseStatements(
  q: Question,
  rng: () => number,
  shuffleStatements: boolean
): Question {
  if (q.type !== 'true_false' || !q.tfStatements || q.tfStatements.length <= 1) {
    return q;
  }

  let statements = [...q.tfStatements];
  if (statements.length > 4) {
    const trues = shuffleArray(statements.filter((s) => s.isCorrect), rng);
    const falses = shuffleArray(statements.filter((s) => !s.isCorrect), rng);
    if (trues.length >= 2 && falses.length >= 2) {
      statements = [...trues.slice(0, 2), ...falses.slice(0, 2)];
    } else {
      statements = shuffleArray(statements, rng).slice(0, 4);
    }
  }

  if (shuffleStatements) {
    statements = shuffleArray(statements, rng);
  }

  return {
    ...q,
    tfStatements: statements,
  };
}

/**
 * Deterministically builds the list of exam questions for a given ExamConfig and examCode.
 * Used identically by ExamRoom (online exam) and PDF/Word Export (printable paper exam).
 */
export function buildExamQuestions(config: ExamConfig): Question[] {
  if (config.customQuestions && config.customQuestions.length > 0) {
    return config.customQuestions;
  }

  const rng = seededRandom(config.examCode || '101');

  const mergedBank = getMergedQuestionBank();

  // Filter by chapter or review exam scope if chosen
  let chapterPool = mergedBank;
  if (config.chapterFilter === 'giua-hk1') {
    chapterPool = mergedBank.filter((q) => q.examType === 'giua-hk1');
    if (chapterPool.length === 0) {
      chapterPool = mergedBank.filter((q) =>
        ['chuong-1', 'chuong-2', 'chuong-3'].includes(q.chapterId)
      );
    }
  } else if (config.chapterFilter === 'cuoi-hk1') {
    chapterPool = mergedBank.filter((q) => q.examType === 'cuoi-hk1');
    if (chapterPool.length === 0) {
      chapterPool = mergedBank.filter((q) =>
        ['chuong-1', 'chuong-2', 'chuong-3', 'chuong-4', 'chuong-5'].includes(q.chapterId)
      );
    }
  } else if (config.chapterFilter === 'giua-hk2') {
    chapterPool = mergedBank.filter((q) => q.examType === 'giua-hk2');
    if (chapterPool.length === 0) {
      chapterPool = mergedBank.filter((q) =>
        ['chuong-6', 'chuong-7'].includes(q.chapterId)
      );
    }
  } else if (config.chapterFilter === 'cuoi-hk2') {
    chapterPool = mergedBank.filter((q) => q.examType === 'cuoi-hk2');
    if (chapterPool.length === 0) {
      chapterPool = mergedBank.filter((q) =>
        ['chuong-6', 'chuong-7', 'chuong-8', 'chuong-9'].includes(q.chapterId)
      );
    }
  } else if (config.chapterFilter !== 'all') {
    chapterPool = mergedBank.filter((q) => q.chapterId === config.chapterFilter);
    if (chapterPool.length === 0) chapterPool = mergedBank;
  }

  // Prioritize lesson-specific questions if a specific lesson is selected
  const lessonPool =
    config.lessonFilter && config.lessonFilter !== 'all'
      ? chapterPool.filter((q) => q.lessonId === config.lessonFilter)
      : [];

  // For True/False, always prioritize balanced 2 Đúng – 2 Sai questions first within each pool
  const shufflePool = (items: Question[], type: Question['type']): Question[] => {
    if (type !== 'true_false') return shuffleArray(items, rng);
    const balanced = shuffleArray(items.filter(isBalancedTrueFalse), rng);
    const others = shuffleArray(items.filter((q) => !isBalancedTrueFalse(q)), rng);
    return [...balanced, ...others];
  };

  const pickByType = (type: Question['type'], count: number): Question[] => {
    if (count <= 0) return [];
    const fromLesson = shufflePool(
      lessonPool.filter((q) => q.type === type),
      type
    );
    if (fromLesson.length >= count) {
      return preferDistinct42(fromLesson, count);
    }
    const chosenIds = new Set(fromLesson.map((q) => q.id));
    const fromChapter = shufflePool(
      chapterPool.filter((q) => q.type === type && !chosenIds.has(q.id)),
      type
    );
    const combined = [...fromLesson, ...fromChapter];
    if (combined.length >= count) {
      return preferDistinct42(combined, count);
    }
    const allChosenIds = new Set(combined.map((q) => q.id));
    const fromGlobal = shufflePool(
      mergedBank.filter((q) => q.type === type && !allChosenIds.has(q.id)),
      type
    );
    return preferDistinct42([...combined, ...fromGlobal], count);
  };

  let shuffledMCQ = pickByType('mcq', config.mcqCount);
  let shuffledTF = pickByType('true_false', config.tfCount);
  let shuffledShort = pickByType('short_answer', config.shortCount);
  let shuffledEssay = pickByType('essay', config.essayCount);

  // Shuffle within each section if shuffleQuestions is enabled (keeps 4 standard MoET parts ordered)
  if (config.shuffleQuestions) {
    shuffledMCQ = shuffleArray(shuffledMCQ, rng);
    shuffledTF = shuffleArray(shuffledTF, rng);
    shuffledShort = shuffleArray(shuffledShort, rng);
    shuffledEssay = shuffleArray(shuffledEssay, rng);
  }

  let selected = [...shuffledMCQ, ...shuffledTF, ...shuffledShort, ...shuffledEssay];

  const optionLabels = ['A', 'B', 'C', 'D'];
  selected = selected.map((q) => {
    if (config.shuffleOptions && q.type === 'mcq' && q.options && q.options.length > 1) {
      const entries = q.options.map((raw, idx) => ({
        body: raw.replace(/^[A-D]\.\s*/i, '').trim(),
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
    if (q.type === 'true_false') {
      return prepareTrueFalseStatements(q, rng, config.shuffleOptions);
    }
    return q;
  });

  return selected;
}

