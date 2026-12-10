import { describe, expect, it } from 'vitest';
import { categoryStats } from '../../src/services/categoryStats';
import type { QuizConfig, QuizResult } from '../../src/types/quiz';

function makeResult(
  categoryName: string,
  score: number,
  correct: number,
  total: number,
  mode: QuizConfig['mode'] = 'standard'
): QuizResult {
  const config: QuizConfig = {
    amount: total,
    categoryId: 9,
    categoryName,
    difficulty: 'easy',
    type: 'any',
    timePerQuestion: 20,
    mode
  };
  return {
    id: Math.random().toString(),
    date: Date.now(),
    config,
    records: [],
    score,
    correctCount: correct,
    total,
    totalTimeMs: 0,
    bestStreak: 0
  };
}

describe('categoryStats', () => {
  it('aggregates games, best score, and accuracy per category', () => {
    const history = [
      makeResult('History', 500, 7, 10),
      makeResult('History', 900, 9, 10),
      makeResult('Sports', 300, 5, 10)
    ];
    const stats = categoryStats(history);

    const hist = stats.find((s) => s.category === 'History')!;
    expect(hist.games).toBe(2);
    expect(hist.bestScore).toBe(900);
    expect(hist.accuracy).toBe(80); // 16/20

    const sports = stats.find((s) => s.category === 'Sports')!;
    expect(sports.games).toBe(1);
    expect(sports.accuracy).toBe(50);
  });

  it('sorts by games played then best score', () => {
    const history = [
      makeResult('A', 100, 1, 10),
      makeResult('B', 500, 5, 10),
      makeResult('B', 600, 6, 10)
    ];
    const stats = categoryStats(history);
    expect(stats[0].category).toBe('B'); // more games
  });

  it('excludes practice sessions', () => {
    const history = [
      makeResult('History', 500, 7, 10),
      makeResult('Practice', 0, 2, 5, 'practice')
    ];
    const stats = categoryStats(history);
    expect(stats.map((s) => s.category)).toEqual(['History']);
  });

  it('returns an empty array for no history', () => {
    expect(categoryStats([])).toEqual([]);
  });
});
