import { Share } from '@capacitor/share';
import type { QuizResult } from '../types/quiz';
import { accuracy } from './scoring';

/** Build a short, shareable summary line for a finished quiz. */
export function buildShareText(result: QuizResult): string {
  const pct = accuracy(result.correctCount, result.total);
  const label =
    result.config.mode === 'daily'
      ? 'Daily Challenge'
      : result.config.categoryName;
  return (
    `QuizRush — ${label}\n` +
    `Score: ${result.score.toLocaleString()} · ` +
    `${result.correctCount}/${result.total} correct (${pct}%)` +
    (result.bestStreak > 1 ? ` · 🔥 ${result.bestStreak} streak` : '')
  );
}

export interface ShareOutcome {
  shared: boolean;
  method: 'native' | 'web' | 'clipboard' | 'none';
}

/**
 * Share a result using the best available mechanism: Capacitor Share on
 * device, the Web Share API in a supporting browser, else the clipboard.
 */
export async function shareResult(result: QuizResult): Promise<ShareOutcome> {
  const text = buildShareText(result);

  // Capacitor Share (native) — canShare reports availability per platform.
  try {
    const { value } = await Share.canShare();
    if (value) {
      await Share.share({ title: 'QuizRush', text, dialogTitle: 'Share your score' });
      return { shared: true, method: 'native' };
    }
  } catch {
    /* fall through to web */
  }

  // Web Share API.
  try {
    const nav = navigator as Navigator & {
      share?: (data: { title?: string; text?: string }) => Promise<void>;
    };
    if (typeof nav.share === 'function') {
      await nav.share({ title: 'QuizRush', text });
      return { shared: true, method: 'web' };
    }
  } catch {
    /* fall through to clipboard */
  }

  // Clipboard fallback.
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return { shared: true, method: 'clipboard' };
    }
  } catch {
    /* ignore */
  }

  return { shared: false, method: 'none' };
}
