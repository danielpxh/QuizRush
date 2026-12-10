import { describe, expect, it } from 'vitest';
import {
  deletePack,
  isQuestionComplete,
  newPack,
  newQuestion,
  packToQuestions,
  playableCount,
  upsertPack,
} from '../../src/services/customPacks';
import type { CustomPack, CustomQuestion } from '../../src/types/quiz';

function mcQuestion(overrides: Partial<CustomQuestion> = {}): CustomQuestion {
  return {
    id: Math.random().toString(),
    type: 'multiple',
    difficulty: 'easy',
    question: 'What is 2 + 2?',
    correctAnswer: '4',
    incorrectAnswers: ['3', '5', '22'],
    ...overrides,
  };
}

describe('newPack / newQuestion', () => {
  it('creates a pack with a trimmed name and no questions', () => {
    const pack = newPack('  Capitals  ');
    expect(pack.name).toBe('Capitals');
    expect(pack.questions).toEqual([]);
    expect(pack.id).toMatch(/^pack_/);
  });

  it('falls back to a default name when blank', () => {
    expect(newPack('   ').name).toBe('Untitled pack');
  });

  it('creates a multiple-choice question skeleton', () => {
    const q = newQuestion();
    expect(q.type).toBe('multiple');
    expect(q.incorrectAnswers).toHaveLength(3);
  });
});

describe('isQuestionComplete', () => {
  it('accepts a full multiple-choice question', () => {
    expect(isQuestionComplete(mcQuestion())).toBe(true);
  });

  it('rejects a question missing text or correct answer', () => {
    expect(isQuestionComplete(mcQuestion({ question: '' }))).toBe(false);
    expect(isQuestionComplete(mcQuestion({ correctAnswer: '  ' }))).toBe(false);
  });

  it('requires at least one wrong answer for multiple choice', () => {
    expect(
      isQuestionComplete(mcQuestion({ incorrectAnswers: ['', '', ''] })),
    ).toBe(false);
  });

  it('accepts a boolean question without wrong answers', () => {
    const q: CustomQuestion = {
      id: '1',
      type: 'boolean',
      difficulty: 'easy',
      question: 'The sky is blue.',
      correctAnswer: 'True',
      incorrectAnswers: [],
    };
    expect(isQuestionComplete(q)).toBe(true);
  });
});

describe('upsertPack / deletePack', () => {
  it('adds a new pack to the front', () => {
    const a = newPack('A');
    const b = newPack('B');
    const result = upsertPack([a], b);
    expect(result.map((p) => p.name)).toEqual(['B', 'A']);
  });

  it('replaces an existing pack by id and bumps updatedAt', () => {
    const a = newPack('A');
    const edited = { ...a, name: 'A2' };
    const result = upsertPack([a], edited);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('A2');
    expect(result[0].updatedAt).toBeGreaterThanOrEqual(a.updatedAt);
  });

  it('removes a pack by id', () => {
    const a = newPack('A');
    const b = newPack('B');
    expect(deletePack([a, b], a.id).map((p) => p.name)).toEqual(['B']);
  });
});

describe('playableCount / packToQuestions', () => {
  const pack: CustomPack = {
    ...newPack('Mixed'),
    questions: [
      mcQuestion({ question: 'Q1' }),
      mcQuestion({ question: '' }), // incomplete, dropped
      {
        id: 'b1',
        type: 'boolean',
        difficulty: 'medium',
        question: 'Water is wet.',
        correctAnswer: 'True',
        incorrectAnswers: [],
      },
    ],
  };

  it('counts only complete questions', () => {
    expect(playableCount(pack)).toBe(2);
  });

  it('converts complete questions, dropping empty incorrect answers', () => {
    const questions = packToQuestions({
      ...newPack('One'),
      questions: [mcQuestion({ incorrectAnswers: ['3', '', '  '] })],
    });
    expect(questions).toHaveLength(1);
    expect(questions[0].answers.sort()).toEqual(['3', '4']);
    expect(questions[0].correctAnswer).toBe('4');
  });

  it('gives boolean questions a fixed True/False answer set', () => {
    const questions = packToQuestions(pack);
    const bool = questions.find((q) => q.type === 'boolean');
    expect(bool?.answers).toEqual(['True', 'False']);
  });

  it('returns an empty array for a pack with no complete questions', () => {
    const empty = { ...newPack('Empty'), questions: [mcQuestion({ question: '' })] };
    expect(packToQuestions(empty)).toEqual([]);
  });
});
