import { Preferences } from '@capacitor/preferences';
import {
  DEFAULT_DAILY,
  DEFAULT_SETTINGS,
  type CustomPack,
  type DailyState,
  type QuizResult,
  type Settings
} from '../types/quiz';

// ─── Key builders ──────────────────────────────────────────────────────────────
//
// All user-specific data is namespaced by userId so that switching accounts on
// the same device never leaks one user's history / settings into another's.
// Guest data (no userId) uses the legacy flat keys so existing installs don't
// lose their history when they haven't signed in yet.

const KEY_AUTH    = 'quizrush.auth';        // not namespaced — holds the current session
const KEY_TOKEN   = 'quizrush.sessionToken'; // OpenTDB session token — not user-specific

function historyKey(userId?: string)  { return userId ? `quizrush.history.${userId}`  : 'quizrush.history'; }
function settingsKey(userId?: string) { return userId ? `quizrush.settings.${userId}` : 'quizrush.settings'; }
function dailyKey(userId?: string)    { return userId ? `quizrush.daily.${userId}`    : 'quizrush.daily'; }
function packsKey(userId?: string)    { return userId ? `quizrush.packs.${userId}`    : 'quizrush.customPacks'; }

const MAX_HISTORY = 50;

// ─── Low-level wrappers ─────────────────────────────────────────────────────────

async function get(key: string): Promise<string | null> {
  try {
    const { value } = await Preferences.get({ key });
    return value;
  } catch {
    return null;
  }
}

async function set(key: string, value: string): Promise<void> {
  try {
    await Preferences.set({ key, value });
  } catch { /* no-op */ }
}

async function remove(key: string): Promise<void> {
  try {
    await Preferences.remove({ key });
  } catch { /* no-op */ }
}

// ─── History ────────────────────────────────────────────────────────────────────

export async function loadHistory(userId?: string): Promise<QuizResult[]> {
  const value = await get(historyKey(userId));
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as QuizResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveResult(result: QuizResult, userId?: string): Promise<QuizResult[]> {
  const history = await loadHistory(userId);
  const next = [result, ...history].slice(0, MAX_HISTORY);
  await set(historyKey(userId), JSON.stringify(next));
  return next;
}

export async function clearHistory(userId?: string): Promise<void> {
  await remove(historyKey(userId));
}

// ─── Settings ───────────────────────────────────────────────────────────────────

export async function loadSettings(userId?: string): Promise<Settings> {
  const value = await get(settingsKey(userId));
  if (!value) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(value) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: Settings, userId?: string): Promise<void> {
  await set(settingsKey(userId), JSON.stringify(settings));
}

// ─── Daily ──────────────────────────────────────────────────────────────────────

export async function loadDaily(userId?: string): Promise<DailyState> {
  const value = await get(dailyKey(userId));
  if (!value) return { ...DEFAULT_DAILY };
  try {
    return { ...DEFAULT_DAILY, ...(JSON.parse(value) as Partial<DailyState>) };
  } catch {
    return { ...DEFAULT_DAILY };
  }
}

export async function saveDaily(state: DailyState, userId?: string): Promise<void> {
  await set(dailyKey(userId), JSON.stringify(state));
}

// ─── Custom packs ───────────────────────────────────────────────────────────────

export async function loadPacks(userId?: string): Promise<CustomPack[]> {
  const value = await get(packsKey(userId));
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as CustomPack[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePacks(packs: CustomPack[], userId?: string): Promise<void> {
  await set(packsKey(userId), JSON.stringify(packs));
}

// ─── Auth (session) ─────────────────────────────────────────────────────────────

export interface StoredAuth {
  accessToken: string;
  user: { id: string; email: string; displayName: string; avatarUrl?: string | null };
}

export async function loadAuth(): Promise<StoredAuth | null> {
  const value = await get(KEY_AUTH);
  if (!value) return null;
  try {
    return JSON.parse(value) as StoredAuth;
  } catch {
    return null;
  }
}

export async function saveAuth(auth: StoredAuth): Promise<void> {
  await set(KEY_AUTH, JSON.stringify(auth));
}

export async function clearAuth(): Promise<void> {
  await remove(KEY_AUTH);
}

// ─── OpenTDB session token (not user-specific) ──────────────────────────────────

export async function loadSessionToken(): Promise<string | null> {
  return get(KEY_TOKEN);
}

export async function saveSessionToken(token: string): Promise<void> {
  await set(KEY_TOKEN, token);
}

export async function clearSessionToken(): Promise<void> {
  await remove(KEY_TOKEN);
}
