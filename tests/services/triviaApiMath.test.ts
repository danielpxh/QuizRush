import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearQuestionCache, fetchQuestions } from '../../src/services/triviaApi';
import type { QuizConfig } from '../../src/types/quiz';

vi.mock('../../src/services/storage', () => ({
  loadSessionToken: vi.fn(async () => null),
  saveSessionToken: vi.fn(async () => undefined),
  clearSessionToken: vi.fn(async () => undefined)
}));
vi.mock('../../src/services/backend', () => ({
  isBackendConfigured: () => false,
  fetchQuestionsFromBackend: vi.fn(async () => [])
}));

const MATH: QuizConfig = {
  amount: 10,
  categoryId: 19,
  categoryName: 'Science: Mathematics',
  difficulty: 'any',
  type: 'any',
  timePerQuestion: 20
};

describe('Mathematics quiz', () => {
  beforeEach(() => clearQuestionCache());
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('always returns the full amount, all Mathematics, even with no network', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const res = await fetchQuestions(MATH);
    expect(res.questions).toHaveLength(10);
    expect(res.questions.every((q) => q.category === 'Science: Mathematics')).toBe(true);
  });

  it('is mostly generated sums, not questions about mathematicians', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const res = await fetchQuestions({ ...MATH, amount: 20 });
    const generated = res.questions.filter((q) => q.id.startsWith('m_'));
    expect(generated.length).toBeGreaterThanOrEqual(14);
  });

  it('works for a single question and for true/false only', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    expect((await fetchQuestions({ ...MATH, amount: 1 })).questions).toHaveLength(1);
    const tf = await fetchQuestions({ ...MATH, type: 'boolean', amount: 8 });
    expect(tf.questions).toHaveLength(8);
    expect(tf.questions.every((q) => q.type === 'boolean')).toBe(true);
  });

  it('respects the chosen difficulty', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const res = await fetchQuestions({ ...MATH, difficulty: 'hard', amount: 10 });
    const generated = res.questions.filter((q) => q.id.startsWith('m_'));
    expect(generated.every((q) => q.difficulty === 'hard')).toBe(true);
  });
});
