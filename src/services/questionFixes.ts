import fixes from '../data/questionFixes.json';
import type { Question } from '../types/quiz';

/** Same idea as the import script: ignore case, punctuation and spacing. */
export function questionKey(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() || text;
}

const hidden = new Set(fixes.hide.map((f) => questionKey(f.question)));
const moved = new Map(
  fixes.move.map((f) => [questionKey(f.question), f.categoryName] as const)
);

export function isHidden(question: string): boolean {
  return hidden.has(questionKey(question));
}

/** The category a question really belongs to, given the one it arrived with. */
export function correctedCategory(question: string, category: string): string {
  return moved.get(questionKey(question)) ?? category;
}

/**
 * Drop questions known to be in the wrong place and fix the label of those that
 * only need moving. A moved question is dropped when the player picked a
 * different category, so a Mathematics quiz never shows it. Questions that were
 * never reported are left exactly as they are.
 */
export function applyFixes(questions: Question[], chosenCategory?: string): Question[] {
  const out: Question[] = [];
  for (const q of questions) {
    if (isHidden(q.question)) continue;
    const target = moved.get(questionKey(q.question));
    if (!target) {
      out.push(q);
      continue;
    }
    if (chosenCategory && target !== chosenCategory) continue;
    out.push({ ...q, category: target });
  }
  return out;
}
