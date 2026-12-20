import type { Difficulty } from '../types/quiz';

/** How a difficulty is written on screen, for example "Easy". */
export function difficultyName(difficulty: Difficulty | 'any'): string {
  switch (difficulty) {
    case 'easy':
      return 'Easy';
    case 'medium':
      return 'Medium';
    case 'hard':
      return 'Hard';
    default:
      return 'Mixed';
  }
}

/** The full label shown next to a quiz or question, for example "Difficulty Level: Easy". */
export function difficultyLabel(difficulty: Difficulty | 'any'): string {
  return `Difficulty Level: ${difficultyName(difficulty)}`;
}
