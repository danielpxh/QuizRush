import { describe, expect, it } from 'vitest';
import { collectMissedRecords } from '../../src/services/practice';
import type {
  AnswerRecord,
  QuizConfig,
  QuizResult,
  Question
} from '../../src/types/quiz';

function makeQuestion(text: string): Question {
  return {
    id: text,
    category: 'Test',
    type: 'multiple',
    difficulty: 'easy',
    question: text,
    correctAnswer: 'A',
    answers: ['A', 'B', 'C', 'D']
  };
}

function makeRecord(text: string, correct: boolean): AnswerRecord {
  return {
    question: makeQuestion(text),
    selected: correct ? 'A' : 'B',
    correct,
    timeMs: 1000
  };
}

function makeResult(records: AnswerRecord[], date = Date.now()): QuizResult {
  const config: QuizConfig = {
    amount: records.length,
    categoryId: 9,
    categoryName: 'General Knowledge',
    difficulty: 'easy',
    type: 'any',
    timePerQuestion: 20
  };
  return {
    id: Math.random().toString(),
    date,
    config,
    records,
    score: 0,
    correctCount: records.filter((r) => r.correct).length,
    total: records.length,
    totalTimeMs: 0,
    bestStreak: 0
  };
}

describe('collectMissedRecords', () => {
  it('returns only incorrect answers', () => {
    const history = [
      makeResult([
        makeRecord('Q1', true),
        makeRecord('Q2', false),
        makeRecord('Q3', false)
      ])
    ];
    const missed = collectMissedRecords(history);
    expect(missed.map((m) => m.question.question)).toEqual(['Q2', 'Q3']);
  });

  it('de-duplicates the same question across games (most recent first)', () => {
    const history = [
      makeResult([makeRecord('Repeat', false)], 2000),
      makeResult([makeRecord('Repeat', false), makeRecord('Other', false)], 1000)
    ];
    const missed = collectMissedRecords(history);
    expect(missed.map((m) => m.question.question)).toEqual(['Repeat', 'Other']);
  });

  it('caps the result at 20 questions', () => {
    const records = Array.from({ length: 30 }, (_, i) =>
      makeRecord(`Q${i}`, false)
    );
    const missed = collectMissedRecords([makeResult(records)]);
    expect(missed).toHaveLength(20);
  });

  it('returns an empty array when nothing was missed', () => {
    const history = [makeResult([makeRecord('Q1', true)])];
    expect(collectMissedRecords(history)).toHaveLength(0);
  });
});
