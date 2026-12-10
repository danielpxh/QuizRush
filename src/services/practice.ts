import type { AnswerRecord, QuizResult } from '../types/quiz';

/** Max questions to include in a single practice session. */
const MAX_PRACTICE = 20;

/**
 * Gather questions the player answered incorrectly (or timed out on) across
 * their history, most recent first, de-duplicated by question text. Capped so
 * a practice run stays a reasonable length.
 */
export function collectMissedRecords(history: QuizResult[]): AnswerRecord[] {
  const seen = new Set<string>();
  const missed: AnswerRecord[] = [];
  for (const result of history) {
    for (const record of result.records) {
      if (record.correct) continue;
      const key = record.question.question;
      if (seen.has(key)) continue;
      seen.add(key);
      missed.push(record);
      if (missed.length >= MAX_PRACTICE) return missed;
    }
  }
  return missed;
}
