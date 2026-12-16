import type { Difficulty, QuizConfig } from '../types/quiz';
import { CATEGORIES, categoryName } from './triviaApi';

/** Local calendar day key, e.g. "2026-12-09". */
export function todayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Deterministic 32-bit hash of a string (FNV-1a). */
function hashString(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** The calendar-day key for the day before the given key. */
export function previousDayKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

/**
 * Given the stored daily state and the day just completed, compute the next
 * state: increment the streak if the previous day was completed, otherwise
 * reset it to 1. A same-day replay keeps the streak but updates the best score.
 */
export function advanceDaily(
  prev: { lastCompletedDay: string | null; streak: number; lastScore: number },
  day: string,
  score: number
): { lastCompletedDay: string; streak: number; lastScore: number } {
  if (prev.lastCompletedDay === day) {
    return { lastCompletedDay: day, streak: prev.streak, lastScore: Math.max(prev.lastScore, score) };
  }
  const continued = prev.lastCompletedDay === previousDayKey(day);
  return {
    lastCompletedDay: day,
    streak: continued ? prev.streak + 1 : 1,
    lastScore: score
  };
}

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * Build the daily challenge config for a given day. Everyone playing on the
 * same calendar day gets the same category and difficulty (10 timed questions).
 */
export function dailyConfig(key = todayKey()): QuizConfig {
  const seed = hashString(key);
  // Skip index 0 ("Any Category") so the daily always has a concrete category.
  const pickable = CATEGORIES.slice(1);
  const category = pickable[seed % pickable.length];
  const difficulty = DIFFICULTIES[(seed >>> 8) % DIFFICULTIES.length];

  return {
    amount: 10,
    categoryId: category.id,
    categoryName: categoryName(category.id),
    difficulty,
    type: 'any',
    timePerQuestion: 15,
    mode: 'daily'
  };
}
