import { Share } from '@capacitor/share';
import type { QuizResult } from '../types/quiz';
import { accuracy } from './scoring';

/** The public app URL — used in share links. */
const APP_URL = import.meta.env.VITE_APP_URL ?? 'https://quizrushfast.vercel.app';

/** Build a shareable summary with a link back to the leaderboard. */
export function buildShareText(result: QuizResult): string {
  const pct = accuracy(result.correctCount, result.total);
  const label =
    result.config.mode === 'daily'
      ? 'Daily Challenge'
      : result.config.categoryName;
  const lines = [
    `🎮 QuizRush — ${label}`,
    `Score: ${result.score.toLocaleString()} · ${result.correctCount}/${result.total} correct (${pct}%)`,
    ...(result.bestStreak > 1 ? [`🔥 ${result.bestStreak} streak`] : []),
    ``,
    `${APP_URL}/tabs/leaderboard`,
  ];
  return lines.join('\n');
}

export interface ShareOutcome {
  shared: boolean;
  method: 'native' | 'web' | 'clipboard' | 'none';
}

export async function shareResult(result: QuizResult): Promise<ShareOutcome> {
  const text = buildShareText(result);
  const url = `${APP_URL}/tabs/leaderboard`;

  // Capacitor Share (native).
  try {
    const { value } = await Share.canShare();
    if (value) {
      await Share.share({ title: 'QuizRush', text, url, dialogTitle: 'Share your score' });
      return { shared: true, method: 'native' };
    }
  } catch { /* fall through */ }

  // Web Share API.
  try {
    const nav = navigator as Navigator & {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
    };
    if (typeof nav.share === 'function') {
      await nav.share({ title: 'QuizRush', text, url });
      return { shared: true, method: 'web' };
    }
  } catch { /* fall through */ }

  // Clipboard fallback — include the link in the copied text.
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return { shared: true, method: 'clipboard' };
    }
  } catch { /* ignore */ }

  return { shared: false, method: 'none' };
}
