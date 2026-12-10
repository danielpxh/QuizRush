import { Preferences } from '@capacitor/preferences';
import {
  DEFAULT_DAILY,
  DEFAULT_SETTINGS,
  type CustomPack,
  type DailyState,
  type QuizResult,
  type Settings
} from '../types/quiz';

const KEY_HISTORY = 'quizrush.history';
const KEY_SETTINGS = 'quizrush.settings';
const KEY_TOKEN = 'quizrush.sessionToken';
const KEY_DAILY = 'quizrush.daily';
const KEY_AUTH = 'quizrush.auth';
const KEY_PACKS = 'quizrush.customPacks';
const MAX_HISTORY = 50;

/** Safe wrappers so a missing storage backend (e.g. in tests) never throws. */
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
  } catch {
    /* no-op when storage is unavailable */
  }
}

async function remove(key: string): Promise<void> {
  try {
    await Preferences.remove({ key });
  } catch {
    /* no-op */
  }
}

export async function loadHistory(): Promise<QuizResult[]> {
  const value = await get(KEY_HISTORY);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as QuizResult[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveResult(result: QuizResult): Promise<QuizResult[]> {
  const history = await loadHistory();
  const next = [result, ...history].slice(0, MAX_HISTORY);
  await set(KEY_HISTORY, JSON.stringify(next));
  return next;
}

export async function clearHistory(): Promise<void> {
  await remove(KEY_HISTORY);
}

export async function loadSettings(): Promise<Settings> {
  const value = await get(KEY_SETTINGS);
  if (!value) return { ...DEFAULT_SETTINGS };
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(value) as Partial<Settings>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  await set(KEY_SETTINGS, JSON.stringify(settings));
}

export async function loadDaily(): Promise<DailyState> {
  const value = await get(KEY_DAILY);
  if (!value) return { ...DEFAULT_DAILY };
  try {
    return { ...DEFAULT_DAILY, ...(JSON.parse(value) as Partial<DailyState>) };
  } catch {
    return { ...DEFAULT_DAILY };
  }
}

export async function saveDaily(state: DailyState): Promise<void> {
  await set(KEY_DAILY, JSON.stringify(state));
}

export async function loadSessionToken(): Promise<string | null> {
  return get(KEY_TOKEN);
}

export async function saveSessionToken(token: string): Promise<void> {
  await set(KEY_TOKEN, token);
}

export async function clearSessionToken(): Promise<void> {
  await remove(KEY_TOKEN);
}

export interface StoredAuth {
  accessToken: string;
  user: { id: string; email: string; displayName: string };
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

export async function loadPacks(): Promise<CustomPack[]> {
  const value = await get(KEY_PACKS);
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as CustomPack[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePacks(packs: CustomPack[]): Promise<void> {
  await set(KEY_PACKS, JSON.stringify(packs));
}
