import type { Question } from '../types/math';

/** Ignore formatting and option order, while retaining the full mathematical content. */
function normalize(text: string): string {
  return text.normalize('NFKC')
    .replace(/^[A-D]\.\s*/, '')
    .replace(/[−–]/g, '-')
    .replace(/\\(?:left|right|,|;|!|quad|qquad|displaystyle)/g, '')
    .replace(/\\dfrac/g, '\\frac')
    .replace(/\$|\s|[.,:;!?]+$/g, '')
    .toLowerCase();
}

export function questionContentKey(q: Question): string {
  return JSON.stringify([
    q.type,
    normalize(q.prompt),
    q.type === 'mcq' ? (q.options || []).map(normalize).sort() : undefined,
    q.type === 'true_false' ? (q.tfStatements || []).map(s => normalize(s.statement)).sort() : undefined,
  ]);
}

/** Keep the existing bank intact; append each new content/ID at most once. */
export function appendDistinctQuestions(existing: Question[], additions: Question[]): Question[] {
  const ids = new Set(existing.map(q => q.id));
  const content = new Set(existing.map(questionContentKey));
  const result = [...existing];
  for (const q of additions) {
    const key = questionContentKey(q);
    if (ids.has(q.id) || content.has(key)) continue;
    ids.add(q.id);
    content.add(key);
    result.push(q);
  }
  return result;
}
