import { Share } from '@capacitor/share';
import type { QuizResult } from '../types/quiz';
import { accuracy } from './scoring';
import { createSharedResult, isBackendConfigured } from './backend';

const APP_URL = import.meta.env.VITE_APP_URL ?? 'https://quizrushfast.vercel.app';

/** Build share text. `shareUrl` is included when available. */
export function buildShareText(result: QuizResult, shareUrl?: string): string {
  const pct = accuracy(result.correctCount, result.total);
  const label =
    result.config.mode === 'daily' ? 'Daily Challenge' : result.config.categoryName;
  const lines = [
    `🎮 QuizRush — ${label}`,
    `Score: ${result.score.toLocaleString()} · ${result.correctCount}/${result.total} correct (${pct}%)`,
    ...(result.bestStreak > 1 ? [`🔥 ${result.bestStreak} streak`] : []),
    ``,
    shareUrl ?? `${APP_URL}/tabs/leaderboard`,
  ];
  return lines.join('\n');
}

export interface ShareOutcome {
  shared: boolean;
  method: 'native' | 'web' | 'clipboard' | 'none';
  shareId?: string;
}

/**
 * Share a result:
 * 1. If the backend is configured, save a shareable snapshot to get a UUID
 *    and produce a URL like /share/<uuid>.
 * 2. Share the URL via Capacitor Share, Web Share API, or clipboard fallback.
 */
export async function shareResult(
  result: QuizResult,
  displayName?: string,
): Promise<ShareOutcome> {
  // Try to persist a public snapshot for the rich preview URL.
  let shareUrl = `${APP_URL}/tabs/leaderboard`;
  let shareId: string | undefined;

  if (isBackendConfigured()) {
    try {
      const { id } = await createSharedResult({
        score: result.score,
        correctCount: result.correctCount,
        total: result.total,
        bestStreak: result.bestStreak,
        totalTimeMs: result.totalTimeMs,
        categoryName: result.config.categoryName,
        difficulty:
          result.config.difficulty === 'any' ? 'any' : result.config.difficulty,
        mode: result.config.mode ?? 'standard',
        displayName,
      });
      shareId = id;
      shareUrl = `${APP_URL}/share/${id}`;
    } catch {
      // Offline or backend unavailable — fall through with leaderboard URL.
    }
  }

  const text = buildShareText(result, shareUrl);

  // Capacitor Share (native iOS/Android).
  try {
    const { value } = await Share.canShare();
    if (value) {
      await Share.share({
        title: 'QuizRush',
        text,
        url: shareUrl,
        dialogTitle: 'Share your score',
      });
      return { shared: true, method: 'native', shareId };
    }
  } catch { /* fall through */ }

  // Web Share API (Chrome on Android, Safari on iOS).
  try {
    const nav = navigator as Navigator & {
      share?: (data: { title?: string; text?: string; url?: string }) => Promise<void>;
    };
    if (typeof nav.share === 'function') {
      await nav.share({ title: 'QuizRush', text, url: shareUrl });
      return { shared: true, method: 'web', shareId };
    }
  } catch { /* fall through */ }

  // Clipboard fallback.
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return { shared: true, method: 'clipboard', shareId };
    }
  } catch { /* ignore */ }

  return { shared: false, method: 'none' };
}
