import type { QuizResult } from '../types/quiz';
import { accuracy } from './scoring';

export interface Achievement {
  id: string;
  icon: string; // emoji
  title: string;
  description: string;
  /** Returns true when the achievement is unlocked by the given history. */
  test: (ctx: AchievementContext) => boolean;
}

export interface AchievementContext {
  history: QuizResult[];
  gamesPlayed: number;
  bestScore: number;
  bestStreak: number;
  perfectGames: number;
  totalCorrect: number;
  categoriesPlayed: Set<string>;
}

export interface AchievementStatus extends Achievement {
  unlocked: boolean;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-game',
    icon: '🎬',
    title: 'Getting Started',
    description: 'Finish your first quiz.',
    test: (c) => c.gamesPlayed >= 1
  },
  {
    id: 'perfect',
    icon: '💯',
    title: 'Flawless',
    description: 'Answer every question in a quiz correctly.',
    test: (c) => c.perfectGames >= 1
  },
  {
    id: 'streak-5',
    icon: '🔥',
    title: 'On Fire',
    description: 'Reach a 5-answer streak.',
    test: (c) => c.bestStreak >= 5
  },
  {
    id: 'streak-10',
    icon: '⚡',
    title: 'Unstoppable',
    description: 'Reach a 10-answer streak.',
    test: (c) => c.bestStreak >= 10
  },
  {
    id: 'score-2000',
    icon: '🏆',
    title: 'High Roller',
    description: 'Score 2,000+ points in a single quiz.',
    test: (c) => c.bestScore >= 2000
  },
  {
    id: 'games-10',
    icon: '🎯',
    title: 'Dedicated',
    description: 'Play 10 quizzes.',
    test: (c) => c.gamesPlayed >= 10
  },
  {
    id: 'correct-100',
    icon: '🧠',
    title: 'Century',
    description: 'Answer 100 questions correctly in total.',
    test: (c) => c.totalCorrect >= 100
  },
  {
    id: 'explorer',
    icon: '🗺️',
    title: 'Explorer',
    description: 'Play quizzes in 5 different categories.',
    test: (c) => c.categoriesPlayed.size >= 5
  }
];

export function buildContext(history: QuizResult[]): AchievementContext {
  let bestScore = 0;
  let bestStreak = 0;
  let perfectGames = 0;
  let totalCorrect = 0;
  const categoriesPlayed = new Set<string>();

  for (const r of history) {
    bestScore = Math.max(bestScore, r.score);
    bestStreak = Math.max(bestStreak, r.bestStreak);
    totalCorrect += r.correctCount;
    if (r.total > 0 && accuracy(r.correctCount, r.total) === 100) perfectGames++;
    categoriesPlayed.add(r.config.categoryName);
  }

  return {
    history,
    gamesPlayed: history.length,
    bestScore,
    bestStreak,
    perfectGames,
    totalCorrect,
    categoriesPlayed
  };
}

export function evaluateAchievements(history: QuizResult[]): AchievementStatus[] {
  const ctx = buildContext(history);
  return ACHIEVEMENTS.map((a) => ({ ...a, unlocked: a.test(ctx) }));
}
