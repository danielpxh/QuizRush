export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionType = 'multiple' | 'boolean' | 'any';

export interface QuizConfig {
  amount: number;
  categoryId: number; // 0 = Any category
  categoryName: string;
  difficulty: Difficulty | 'any';
  type: QuestionType;
  timePerQuestion: number; // seconds; 0 = no timer
}

export interface Category {
  id: number;
  name: string;
}

/** A question normalized for use inside the app. */
export interface Question {
  id: string;
  category: string;
  type: 'multiple' | 'boolean';
  difficulty: Difficulty;
  question: string;
  correctAnswer: string;
  /** All answer options, already shuffled. */
  answers: string[];
}

export interface AnswerRecord {
  question: Question;
  selected: string | null; // null = timed out / skipped
  correct: boolean;
  timeMs: number;
}

export interface QuizResult {
  id: string;
  date: number; // epoch ms
  config: QuizConfig;
  records: AnswerRecord[];
  score: number; // points
  correctCount: number;
  total: number;
  totalTimeMs: number;
  bestStreak: number;
}

export interface Settings {
  sound: boolean;
  haptics: boolean;
  theme: 'light' | 'dark' | 'system';
}

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  haptics: true,
  theme: 'system'
};

export const DEFAULT_CONFIG: QuizConfig = {
  amount: 10,
  categoryId: 0,
  categoryName: 'Any Category',
  difficulty: 'any',
  type: 'any',
  timePerQuestion: 20
};
