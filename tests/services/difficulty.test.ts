import { describe, expect, it } from 'vitest';
import { difficultyLabel, difficultyName } from '../../src/services/difficulty';

describe('difficulty labels', () => {
  it('writes each level with a capital letter', () => {
    expect(difficultyName('easy')).toBe('Easy');
    expect(difficultyName('medium')).toBe('Medium');
    expect(difficultyName('hard')).toBe('Hard');
  });

  it('calls a mixed quiz "Mixed"', () => {
    expect(difficultyName('any')).toBe('Mixed');
  });

  it('adds the "Difficulty Level" prefix', () => {
    expect(difficultyLabel('easy')).toBe('Difficulty Level: Easy');
    expect(difficultyLabel('any')).toBe('Difficulty Level: Mixed');
  });
});
