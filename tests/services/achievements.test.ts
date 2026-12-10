import { describe, expect, it } from 'vitest';
import { buildContext, evaluateAchievements } from '../../src/services/achievements';
import type { QuizConfig, QuizResult } from '../../src/types/quiz';

function makeResult(partial: Partial<QuizResult> = {}): QuizResult {
  const config: QuizConfig = {
    amount: 10,
    categoryId: 9,
    categoryName: 'General Knowledge',
    difficulty: 'easy',
    type: 'any',
    timePerQuestion: 20,
    ...(partial.config ?? {})
  };
  const base: QuizResult = {
    id: Math.random().toString(),
    date: Date.now(),
    config,
    records: [],
    score: 500,
    correctCount: 7,
    total: 10,
    totalTimeMs: 30_000,
    bestStreak: 3
  };
  return { ...base, ...partial, config };
}

describe('buildContext', () => {
  it('aggregates best score, streak, perfect games, and totals', () => {
    const history = [
      makeResult({ score: 800, bestStreak: 4, correctCount: 10, total: 10 }),
      makeResult({ score: 1200, bestStreak: 7, correctCount: 5, total: 10 })
    ];
    const ctx = buildContext(history);
    expect(ctx.gamesPlayed).toBe(2);
    expect(ctx.bestScore).toBe(1200);
    expect(ctx.bestStreak).toBe(7);
    expect(ctx.perfectGames).toBe(1);
    expect(ctx.totalCorrect).toBe(15);
  });

  it('tracks distinct categories played', () => {
    const history = [
      makeResult({ config: { categoryName: 'History' } as QuizConfig }),
      makeResult({ config: { categoryName: 'Sports' } as QuizConfig }),
      makeResult({ config: { categoryName: 'History' } as QuizConfig })
    ];
    expect(buildContext(history).categoriesPlayed.size).toBe(2);
  });
});

describe('evaluateAchievements', () => {
  it('unlocks nothing for an empty history', () => {
    const unlocked = evaluateAchievements([]).filter((a) => a.unlocked);
    expect(unlocked).toHaveLength(0);
  });

  it('unlocks "first game" after one quiz', () => {
    const list = evaluateAchievements([makeResult()]);
    expect(list.find((a) => a.id === 'first-game')?.unlocked).toBe(true);
  });

  it('unlocks "flawless" on a 100% quiz', () => {
    const list = evaluateAchievements([
      makeResult({ correctCount: 10, total: 10 })
    ]);
    expect(list.find((a) => a.id === 'perfect')?.unlocked).toBe(true);
  });

  it('unlocks streak tiers at the right thresholds', () => {
    const at5 = evaluateAchievements([makeResult({ bestStreak: 5 })]);
    expect(at5.find((a) => a.id === 'streak-5')?.unlocked).toBe(true);
    expect(at5.find((a) => a.id === 'streak-10')?.unlocked).toBe(false);

    const at10 = evaluateAchievements([makeResult({ bestStreak: 10 })]);
    expect(at10.find((a) => a.id === 'streak-10')?.unlocked).toBe(true);
  });

  it('unlocks "high roller" at 2000 points', () => {
    const list = evaluateAchievements([makeResult({ score: 2000 })]);
    expect(list.find((a) => a.id === 'score-2000')?.unlocked).toBe(true);
  });

  it('unlocks "explorer" after 5 distinct categories', () => {
    const history = ['A', 'B', 'C', 'D', 'E'].map((name) =>
      makeResult({ config: { categoryName: name } as QuizConfig })
    );
    expect(
      evaluateAchievements(history).find((a) => a.id === 'explorer')?.unlocked
    ).toBe(true);
  });
});
