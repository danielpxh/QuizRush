import type { AnswerRecord, Difficulty } from '../types/quiz';

const BASE_POINTS: Record<Difficulty, number> = {
  easy: 100,
  medium: 150,
  hard: 200
};

/**
 * Points for a single correct answer. A speed bonus (up to +50%) rewards
 * answering quickly when a timer is active.
 */
export function pointsForAnswer(
  difficulty: Difficulty,
  timeMs: number,
  timePerQuestion: number,
  streak: number
): number {
  const base = BASE_POINTS[difficulty] ?? 100;
  let speedBonus = 0;
  if (timePerQuestion > 0) {
    const fraction = Math.max(0, 1 - timeMs / (timePerQuestion * 1000));
    speedBonus = Math.round(base * 0.5 * fraction);
  }
  // Streak bonus: +10% per consecutive correct answer, capped at +50%.
  const streakBonus = Math.round(base * Math.min(streak, 5) * 0.1);
  return base + speedBonus + streakBonus;
}

export function summarize(records: AnswerRecord[]) {
  let correctCount = 0;
  let totalTimeMs = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const r of records) {
    totalTimeMs += r.timeMs;
    if (r.correct) {
      correctCount++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
    }
  }
  return { correctCount, totalTimeMs, bestStreak };
}

export function accuracy(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}
