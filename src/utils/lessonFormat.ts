import { Chapter, LessonTheory } from '../types/math';

/**
 * Formats a lesson title cleanly: numeric lessons get "Bài X: ...",
 * while Luyện tập chung, Bài tập cuối chương, and Hoạt động thực hành show their title directly.
 */
export function formatLessonDisplayTitle(
  lesson: Pick<LessonTheory, 'number' | 'title'>
): string {
  return typeof lesson.number === 'number'
    ? `Bài ${lesson.number}: ${lesson.title}`
    : lesson.title;
}

/**
 * Short prefix/label for headers, pills, or "Đã nắm vững lý thuyết ...?"
 */
export function formatLessonShortTitle(
  lesson: Pick<LessonTheory, 'id' | 'number' | 'title'>
): string {
  if (typeof lesson.number === 'number') return `Bài ${lesson.number}`;
  if (lesson.id.startsWith('luyen-tap-chung')) return 'Luyện tập chung';
  return lesson.title;
}

/**
 * Formats chapter title cleanly (handling Hoạt động thực hành trải nghiệm).
 */
export function formatChapterDisplayTitle(
  chapter: Pick<Chapter, 'number' | 'title' | 'term'>
): string {
  return chapter.term === 'chuyende'
    ? chapter.title
    : `Chương ${chapter.number}: ${chapter.title}`;
}
