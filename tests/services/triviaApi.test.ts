import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearQuestionCache,
  fetchQuestions,
  categoryName
} from '../../src/services/triviaApi';
import type { QuizConfig } from '../../src/types/quiz';

// Keep storage (session token) out of these tests — Preferences has no backend
// in jsdom and our storage wrappers already swallow errors, returning null.
vi.mock('../../src/services/storage', () => ({
  loadSessionToken: vi.fn(async () => null),
  saveSessionToken: vi.fn(async () => undefined),
  clearSessionToken: vi.fn(async () => undefined)
}));

// Force the "no backend" path regardless of the developer's local .env, so
// every stubbed fetch below maps 1:1 onto the OpenTDB calls we care about.
vi.mock('../../src/services/backend', () => ({
  isBackendConfigured: () => false,
  fetchQuestionsFromBackend: vi.fn(async () => [])
}));

const CONFIG: QuizConfig = {
  amount: 3,
  categoryId: 9,
  categoryName: 'General Knowledge',
  difficulty: 'easy',
  type: 'multiple',
  timePerQuestion: 20
};

function makeRaw(i: number) {
  return {
    category: 'General Knowledge',
    type: 'multiple' as const,
    difficulty: 'easy' as const,
    question: `Question ${i}?`,
    correct_answer: `Correct ${i}`,
    incorrect_answers: [`Wrong ${i}a`, `Wrong ${i}b`, `Wrong ${i}c`]
  };
}

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body
  } as Response;
}

function successBody(count: number) {
  return {
    response_code: 0,
    results: Array.from({ length: count }, (_, i) => makeRaw(i))
  };
}

describe('triviaApi.fetchQuestions', () => {
  beforeEach(async () => {
    clearQuestionCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    // Let any background prefetch from the previous case finish its
    // microtasks before the next test stubs the network again.
    await Promise.resolve();
    await Promise.resolve();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('fetches a batch, serves the requested amount, and pools the rest', async () => {
    // The API layer first requests a session token, then the question batch.
    // Route by URL so background prefetches/token calls resolve predictably.
    const fetchMock = vi.fn((url: string) => {
      if (url.includes('api_token.php')) {
        return Promise.resolve(jsonResponse({ response_code: 0, token: 'tok' }));
      }
      return Promise.resolve(jsonResponse(successBody(20)));
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await fetchQuestions(CONFIG);
    expect(res.offline).toBe(false);
    expect(res.questions).toHaveLength(3);

    // Second call for the same config serves from the pooled remainder.
    const res2 = await fetchQuestions(CONFIG);
    expect(res2.questions).toHaveLength(3);
    // The served questions should be different objects from the first batch.
    expect(res2.questions[0].id).not.toBe(res.questions[0].id);
  });

  it('decodes HTML entities and normalizes answers', async () => {
    const body = {
      response_code: 0,
      results: [
        {
          category: 'Science',
          type: 'multiple' as const,
          difficulty: 'easy' as const,
          question: 'What is 2 &amp; 2?',
          correct_answer: '4 &quot;four&quot;',
          incorrect_answers: ['5', '3', '2']
        }
      ]
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(body)));

    const res = await fetchQuestions({ ...CONFIG, amount: 1 });
    const q = res.questions[0];
    expect(q.question).toBe('What is 2 & 2?');
    expect(q.correctAnswer).toBe('4 "four"');
    expect(q.answers).toContain('4 "four"');
    expect(q.answers).toHaveLength(4);
  });

  it('falls back to local questions when the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    const res = await fetchQuestions(CONFIG);
    expect(res.offline).toBe(true);
    expect(res.questions.length).toBeGreaterThan(0);
    expect(res.questions.length).toBeLessThanOrEqual(CONFIG.amount);
  });

  it('keeps the chosen category when offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));

    const computers = await fetchQuestions({ ...CONFIG, categoryId: 18, difficulty: 'any', type: 'any', amount: 10 });
    expect(computers.questions.length).toBeGreaterThan(0);
    expect(computers.questions.every((q) => q.category === 'Science: Computers')).toBe(true);

    // A second category: only that subject, however many are bundled.
    clearQuestionCache();
    const mythology = await fetchQuestions({ ...CONFIG, categoryId: 20, difficulty: 'any', type: 'any' });
    expect(mythology.questions.every((q) => q.category === 'Mythology')).toBe(true);
  });

  it('retries after a rate limit (HTTP 429) then succeeds', async () => {
    vi.useFakeTimers();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 429))
      .mockResolvedValueOnce(jsonResponse(successBody(20)));
    vi.stubGlobal('fetch', fetchMock);

    const promise = fetchQuestions(CONFIG);
    // Advance past the backoff delay so the retry runs.
    await vi.advanceTimersByTimeAsync(6000);
    const res = await promise;

    expect(res.offline).toBe(false);
    expect(res.questions).toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('goes offline if rate limiting persists past the retry budget', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 429)));

    const promise = fetchQuestions(CONFIG);
    await vi.advanceTimersByTimeAsync(20_000);
    const res = await promise;

    expect(res.offline).toBe(true);
    expect(res.questions.length).toBeGreaterThan(0);
  });
});

describe('categoryName', () => {
  it('maps known ids and defaults unknown ones', () => {
    expect(categoryName(9)).toBe('General Knowledge');
    expect(categoryName(0)).toBe('Any Category');
    expect(categoryName(99999)).toBe('Any Category');
  });
});
