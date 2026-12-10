import { describe, expect, it } from 'vitest';
import { buildShareText } from '../../src/services/share';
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
    id: 'r1',
    date: 0,
    config,
    records: [],
    score: 1500,
    correctCount: 8,
    total: 10,
    totalTimeMs: 0,
    bestStreak: 4
  };
  return { ...base, ...partial, config };
}

describe('buildShareText', () => {
  it('includes category, score, correct count, and accuracy', () => {
    const text = buildShareText(makeResult());
    expect(text).toContain('General Knowledge');
    expect(text).toContain('1,500');
    expect(text).toContain('8/10');
    expect(text).toContain('80%');
  });

  it('includes the streak when greater than 1', () => {
    expect(buildShareText(makeResult({ bestStreak: 4 }))).toContain('4 streak');
  });

  it('omits the streak when 1 or 0', () => {
    expect(buildShareText(makeResult({ bestStreak: 1 }))).not.toContain('streak');
  });

  it('labels daily challenges distinctly', () => {
    const text = buildShareText(
      makeResult({ config: { mode: 'daily' } as QuizConfig })
    );
    expect(text).toContain('Daily Challenge');
  });
});
