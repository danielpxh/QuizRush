import { describe, expect, it } from 'vitest';
import { toScorePayload } from '../../src/services/backend';
import type { QuizConfig, QuizResult } from '../../src/types/quiz';

function makeResult(partial: Partial<QuizResult> = {}): QuizResult {
  const config: QuizConfig = {
    amount: 10,
    categoryId: 9,
    categoryName: 'General Knowledge',
    difficulty: 'medium',
    type: 'any',
    timePerQuestion: 20,
    mode: 'standard',
    ...(partial.config ?? {}),
  };
  const base: QuizResult = {
    id: 'r1',
    date: 0,
    config,
    records: [],
    score: 1200,
    correctCount: 7,
    total: 10,
    totalTimeMs: 45000,
    bestStreak: 3,
  };
  return { ...base, ...partial, config };
}

describe('toScorePayload', () => {
  it('maps a QuizResult to the API score payload', () => {
    const payload = toScorePayload(makeResult());
    expect(payload).toEqual({
      score: 1200,
      correctCount: 7,
      total: 10,
      bestStreak: 3,
      totalTimeMs: 45000,
      categoryName: 'General Knowledge',
      difficulty: 'medium',
      mode: 'standard',
    });
  });

  it('defaults mode to "standard" when the config omits it', () => {
    const config = {
      amount: 10,
      categoryId: 9,
      categoryName: 'Science',
      difficulty: 'easy',
      type: 'any',
      timePerQuestion: 20,
    } as QuizConfig;
    const payload = toScorePayload(makeResult({ config }));
    expect(payload.mode).toBe('standard');
  });

  it('carries the daily mode through', () => {
    const payload = toScorePayload(
      makeResult({ config: { mode: 'daily' } as QuizConfig }),
    );
    expect(payload.mode).toBe('daily');
  });
});
