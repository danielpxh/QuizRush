import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { QuizMode } from '../../src/types/quiz';
import Quiz from '../../src/pages/Quiz';

let mode: QuizMode = 'standard';

vi.mock('../../src/context/AuthContext', () => ({
  useAuth: () => ({ syncResult: vi.fn() }),
}));

vi.mock('../../src/context/QuizContext', () => ({
  useQuiz: () => ({
    questions: [{
      id: '1', category: 'Test', type: 'boolean', difficulty: 'easy',
      question: 'Is this a test?', correctAnswer: 'True', answers: ['True', 'False'],
    }],
    currentIndex: 0,
    score: 0,
    streak: 0,
    config: { mode, timePerQuestion: 20 },
    offline: false,
    answer: vi.fn(),
    finishQuiz: vi.fn(),
    resetGame: vi.fn(),
    settings: { sound: false, haptics: false },
  }),
}));

const pauseButton = () => {
  const { container } = render(<Quiz />);
  return container.querySelector('[aria-label="Pause quiz"]');
};

describe('pausing', () => {
  it.each(['standard', 'daily', 'custom'] as QuizMode[])('is not possible in a %s game', (m) => {
    mode = m;
    expect(pauseButton()).toBeNull();
  });

  it('is possible in practice', () => {
    mode = 'practice';
    expect(pauseButton()).not.toBeNull();
  });
});
