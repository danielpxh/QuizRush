import type { QuizResult } from '../types/quiz';
import { accuracy } from './scoring';

export interface CategoryStat {
  category: string;
  games: number;
  bestScore: number;
  correct: number;
  total: number;
  accuracy: number;
}

/**
 * Aggregate per-category performance across history. Practice sessions are
 * excluded. Sorted by games played (desc), then best score (desc).
 */
export function categoryStats(history: QuizResult[]): CategoryStat[] {
  const map = new Map<string, Omit<CategoryStat, 'accuracy'>>();

  for (const r of history) {
    if (r.config.mode === 'practice') continue;
    const name = r.config.categoryName;
    const entry =
      map.get(name) ??
      { category: name, games: 0, bestScore: 0, correct: 0, total: 0 };
    entry.games += 1;
    entry.bestScore = Math.max(entry.bestScore, r.score);
    entry.correct += r.correctCount;
    entry.total += r.total;
    map.set(name, entry);
  }

  return [...map.values()]
    .map((e) => ({ ...e, accuracy: accuracy(e.correct, e.total) }))
    .sort((a, b) => b.games - a.games || b.bestScore - a.bestScore);
}
