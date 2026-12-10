import { describe, expect, it } from 'vitest';
import { accuracy, pointsForAnswer, summarize } from '../../src/services/scoring';
import type { AnswerRecord, Difficulty, Question } from '../../src/types/quiz';

function makeRecord(correct: boolean, timeMs = 1000): AnswerRecord {
  const q: Question = {
    id: Math.random().toString(),
    category: 'Test',
    type: 'multiple',
    difficulty: 'easy',
    question: 'Q?',
    correctAnswer: 'A',
    answers: ['A', 'B', 'C', 'D']
  };
  return { question: q, selected: correct ? 'A' : 'B', correct, timeMs };
}

describe('pointsForAnswer', () => {
  it('awards base points per difficulty with no timer and no streak', () => {
    expect(pointsForAnswer('easy', 0, 0, 0)).toBe(100);
    expect(pointsForAnswer('medium', 0, 0, 0)).toBe(150);
    expect(pointsForAnswer('hard', 0, 0, 0)).toBe(200);
  });

  it('adds the full speed bonus for an instant answer', () => {
    // easy base 100, +50% speed bonus when timeMs = 0 => 150
    expect(pointsForAnswer('easy', 0, 20, 0)).toBe(150);
  });

  it('gives no speed bonus when the answer takes the full time', () => {
    expect(pointsForAnswer('easy', 20_000, 20, 0)).toBe(100);
  });

  it('scales the speed bonus linearly with remaining time', () => {
    // half the time used => half of the +50% => +25% of 100 = 25
    expect(pointsForAnswer('easy', 10_000, 20, 0)).toBe(125);
  });

  it('adds a streak bonus of 10% per streak, capped at 5', () => {
    expect(pointsForAnswer('easy', 0, 0, 3)).toBe(130); // +30%
    expect(pointsForAnswer('easy', 0, 0, 5)).toBe(150); // +50%
    expect(pointsForAnswer('easy', 0, 0, 99)).toBe(150); // capped at 5
  });

  it('falls back to base 100 for an unknown difficulty', () => {
    expect(pointsForAnswer('weird' as Difficulty, 0, 0, 0)).toBe(100);
  });
});

describe('summarize', () => {
  it('counts correct answers, total time, and the best streak', () => {
    const records = [
      makeRecord(true, 500),
      makeRecord(true, 700),
      makeRecord(false, 300),
      makeRecord(true, 400)
    ];
    const s = summarize(records);
    expect(s.correctCount).toBe(3);
    expect(s.totalTimeMs).toBe(1900);
    expect(s.bestStreak).toBe(2);
  });

  it('handles an all-correct run', () => {
    const records = [makeRecord(true), makeRecord(true), makeRecord(true)];
    expect(summarize(records).bestStreak).toBe(3);
  });

  it('returns zeros for an empty record set', () => {
    const s = summarize([]);
    expect(s).toEqual({ correctCount: 0, totalTimeMs: 0, bestStreak: 0 });
  });
});

describe('accuracy', () => {
  it('computes a rounded percentage', () => {
    expect(accuracy(1, 3)).toBe(33);
    expect(accuracy(2, 3)).toBe(67);
    expect(accuracy(10, 10)).toBe(100);
  });

  it('returns 0 when there are no questions', () => {
    expect(accuracy(0, 0)).toBe(0);
  });
});
