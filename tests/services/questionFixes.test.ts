import { describe, expect, it } from 'vitest';
import { applyFixes, isHidden, correctedCategory } from '../../src/services/questionFixes';
import type { Question } from '../../src/types/quiz';

const q = (question: string, category: string): Question => ({
  id: 'x', category, type: 'multiple', difficulty: 'easy',
  question, correctAnswer: 'a', answers: ['a', 'b']
});

describe('questionFixes', () => {
  it('hides a mathematician question, ignoring case and punctuation', () => {
    expect(isHidden('Who proved Fermat\'s Last Theorem?')).toBe(true);
    expect(isHidden('WHO proved Fermat\u2019s last theorem')).toBe(true);
    expect(isHidden('Who proved the Poincare conjecture?')).toBe(false);
  });

  it('drops hidden questions', () => {
    const out = applyFixes([q('Who proved Fermat\'s Last Theorem?', 'Science: Mathematics'), q('What is 2+2?', 'Science: Mathematics')]);
    expect(out.map((x) => x.question)).toEqual(['What is 2+2?']);
  });

  it('moves a physics question out of Mathematics', () => {
    const text = 'E = MC3';
    expect(correctedCategory(text, 'Science: Mathematics')).toBe('Science & Nature');
    // In a Mathematics quiz it is dropped, in "Any category" it stays with the new label.
    expect(applyFixes([q(text, 'Science: Mathematics')], 'Science: Mathematics')).toHaveLength(0);
    expect(applyFixes([q(text, 'Science: Mathematics')])[0].category).toBe('Science & Nature');
  });

  it('leaves other questions alone', () => {
    const one = q('What is the capital of France?', 'Geography');
    expect(applyFixes([one], 'Geography')).toEqual([one]);
  });
});
