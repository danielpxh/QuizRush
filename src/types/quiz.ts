export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionType = 'multiple' | 'boolean' | 'any';

export type QuizMode = 'standard' | 'daily' | 'practice' | 'custom';

/** A user-authored question (plain data, before normalization for play). */
export interface CustomQuestion {
  id: string;
  type: 'multiple' | 'boolean';
  difficulty: Difficulty;
  question: string;
  correctAnswer: string;
  /** Wrong answers. For boolean questions this is derived, not stored. */
  incorrectAnswers: string[];
}

/** A named collection of user-authored questions, stored on-device. */
export interface CustomPack {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  questions: CustomQuestion[];
}

export interface QuizConfig {
  amount: number;
  categoryId: number; // 0 = Any category, -1 = practice
  categoryName: string;
  difficulty: Difficulty | 'any';
  type: QuestionType;
  timePerQuestion: number; // seconds; 0 = no timer
  mode?: QuizMode; // defaults to 'standard' when absent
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
  /** UI language. 'auto' follows the device language. */
  locale: 'auto' | 'en' | 'es';
}

export interface DailyState {
  /** The calendar-day key ("YYYY-MM-DD") the player last completed. */
  lastCompletedDay: string | null;
  /** Consecutive-day completion streak. */
  streak: number;
  /** Best score achieved on the most recently completed daily. */
  lastScore: number;
}

export const DEFAULT_DAILY: DailyState = {
  lastCompletedDay: null,
  streak: 0,
  lastScore: 0
};

export const DEFAULT_SETTINGS: Settings = {
  sound: true,
  haptics: true,
  theme: 'system',
  locale: 'auto'
};

export const DEFAULT_CONFIG: QuizConfig = {
  amount: 10,
  categoryId: 0,
  categoryName: 'Any Category',
  difficulty: 'any',
  type: 'any',
  timePerQuestion: 20
};
