import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import katex from 'katex';
import { AN_GIANG_HK1_SUPPLEMENT as raw } from '../src/data/anGiangHk1Supplement';
import { QUESTION_BANK } from '../src/data/questionsBank';
import { questionContentKey, appendDistinctQuestions } from '../src/data/questionBankDedup';
import { TOAN_9_CHAPTERS } from '../src/data/toan9Curriculum';
import { resolveBankAssetImage } from '../src/services/bankAssetImage';

const root = fileURLToPath(new URL('../', import.meta.url));
assert.equal(raw.length, 334);
assert.equal(new Set(raw.map(q => q.id)).size, raw.length);
const appended = QUESTION_BANK.filter(q => raw.some(r => r.id === q.id));
assert.equal(appended.length, 332);
assert.equal(new Set(appended.map(questionContentKey)).size, appended.length);
let formulaCount = 0;
function mathCheck(value: unknown) {
  if (typeof value === 'string') {
    assert.equal((value.match(/\$/g) || []).length % 2, 0, value);
    for (const m of value.matchAll(/\$([^$]+)\$/g)) {
      katex.renderToString(m[1], { throwOnError: true, strict: false });
      formulaCount++;
    }
  } else if (Array.isArray(value)) value.forEach(mathCheck);
  else if (value && typeof value === 'object') Object.values(value).forEach(mathCheck);
}
for (const q of raw) {
  const chapter = TOAN_9_CHAPTERS.find(c => c.id === q.chapterId);
  assert.ok(chapter?.lessons.some(l => l.id === q.lessonId), q.id);
  assert.ok(q.prompt && q.explanation && q.sourceTitle, q.id);
  if (q.type === 'mcq') {
    assert.equal(q.options?.length, 4, q.id);
    assert.ok(q.correctOptionIndex! >= 0 && q.correctOptionIndex! <= 3, q.id);
  }
  if (q.type === 'true_false') {
    assert.equal(q.tfStatements?.length, 4, q.id);
    assert.equal(new Set(q.tfStatements?.map(s => s.id)).size, 4, q.id);
  }
  if (q.type === 'short_answer') assert.ok(q.shortAnswerKey, q.id);
  if (q.type === 'essay') assert.ok(q.essaySolution, q.id);
  for (const img of q.images || []) assert.ok(existsSync(root + 'public' + img.dataUrl), q.id);
  mathCheck(q);
}
for (let n = 1; n <= 12; n++) {
  const exam = raw.filter(q => q.id.startsWith(`ag2627-de${String(n).padStart(2, '0')}-`));
  assert.equal(exam.length, 22);
  assert.equal(exam.reduce((s, q) => s + q.defaultPoints, 0), 10);
  const keys = exam.filter(q => q.type === 'mcq').map(q => q.correctOptionIndex);
  for (let i = 0; i < 4; i++) assert.equal(keys.filter(k => k === i).length, 3);
  const levelPoints = { NB: 0, TH: 0, VD: 0, VDC: 0 };
  let ideas = 0;
  for (const q of exam) {
    const parts = q.assessmentParts || [{ label: '', difficulty: q.difficulty, points: q.defaultPoints }];
    for (const part of parts) { levelPoints[part.difficulty] += part.points; ideas++; }
  }
  assert.equal(ideas, 29);
  assert.deepEqual(levelPoints, { NB: 4, TH: 3, VD: 3, VDC: 0 });
}
const mc = raw.find(q => q.type === 'mcq')!;
assert.equal(appendDistinctQuestions([mc], [{ ...mc, id: 'duplicate', options: [...mc.options!].reverse() }]).length, 1);
assert.equal(appendDistinctQuestions([mc], [{ ...mc, id: 'different', prompt: mc.prompt + ' (dữ kiện khác)' }]).length, 2);
// Actual image bytes survive lazy conversion, and repeat exports reuse a cached request.
const image = raw.find(q => q.images?.length)?.images![0];
assert.ok(image);
const bytes = readFileSync(root + 'public' + image.dataUrl);
let requests = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => { requests++; return new Response(bytes, { headers: { 'Content-Type': 'image/png' } }); };
try {
  const a = await resolveBankAssetImage(image.dataUrl);
  const b = await resolveBankAssetImage(image.dataUrl);
  assert.equal(a, b);
  assert.equal(requests, 1);
  assert.deepEqual(Buffer.from(a.split(',')[1], 'base64'), bytes);
  assert.equal(await resolveBankAssetImage('https://example.com/image.png'), 'https://example.com/image.png');
  assert.equal(requests, 1);
} finally { globalThis.fetch = originalFetch; }
console.log(`PASS: 334 nguồn → 332 câu mới; 12 đề × 29 ý, 40/30/30; ${formulaCount} công thức; hình Word giữ nguyên byte.`);
