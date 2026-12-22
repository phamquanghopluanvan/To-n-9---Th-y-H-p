import { Question } from '../types/math';
import { TOAN9_BANK_HK1 } from './toan9BankHK1';
import { TOAN9_BANK_HK2 } from './toan9BankHK2';
import { TOAN9_CHAPTER1_BANK } from './chapter1PdfBank';
import { AN_GIANG_HK1_SUPPLEMENT } from './anGiangHk1Supplement';
import { appendDistinctQuestions } from './questionBankDedup';

export const QUESTION_BANK: Question[] = appendDistinctQuestions([
  ...TOAN9_CHAPTER1_BANK,
  ...TOAN9_BANK_HK1.filter((q) => q.chapterId !== 'chuong-1'),
  ...TOAN9_BANK_HK2,
], AN_GIANG_HK1_SUPPLEMENT);

// Preserve distinct question families when sampling practice/exam sets.
export function preferDistinct42(items: Question[], count: number): Question[] {
  const seen = new Set<string>();
  const first: Question[] = [];
  const reserve: Question[] = [];
  for (const item of items) {
    const key = item.id;
    if (seen.has(key)) {
      reserve.push(item);
    } else {
      seen.add(key);
      first.push(item);
    }
    if (first.length >= count) break;
  }
  return first.concat(reserve).slice(0, count);
}
