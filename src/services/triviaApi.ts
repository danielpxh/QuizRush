import type { Category, Difficulty, Question, QuizConfig } from '../types/quiz';
import { LOCAL_QUESTIONS, type RawQuestion } from '../data/localQuestions';
import {
  clearSessionToken,
  loadSessionToken,
  saveSessionToken
} from './storage';

const API_BASE = 'https://opentdb.com';

/**
 * Open Trivia DB response codes:
 * 0 = success, 1 = no results, 2 = invalid parameter,
 * 3 = token not found, 4 = token empty (all questions used).
 */
const RC_SUCCESS = 0;
const RC_TOKEN_NOT_FOUND = 3;
const RC_TOKEN_EMPTY = 4;

/** Curated category list from Open Trivia DB (stable IDs). */
export const CATEGORIES: Category[] = [
  { id: 0, name: 'Any Category' },
  { id: 9, name: 'General Knowledge' },
  { id: 17, name: 'Science & Nature' },
  { id: 18, name: 'Science: Computers' },
  { id: 19, name: 'Science: Mathematics' },
  { id: 22, name: 'Geography' },
  { id: 23, name: 'History' },
  { id: 11, name: 'Entertainment: Film' },
  { id: 12, name: 'Entertainment: Music' },
  { id: 15, name: 'Entertainment: Video Games' },
  { id: 21, name: 'Sports' },
  { id: 20, name: 'Mythology' },
  { id: 27, name: 'Animals' }
];

/** Decode HTML entities returned by the API (e.g. &quot; &#039;). */
function decodeHtml(input: string): string {
  const el = typeof document !== 'undefined' ? document.createElement('textarea') : null;
  if (!el) return input;
  el.innerHTML = input;
  return el.value;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

let questionSeq = 0;

function normalize(raw: RawQuestion): Question {
  const correct = decodeHtml(raw.correct_answer);
  const incorrect = raw.incorrect_answers.map(decodeHtml);
  const answers =
    raw.type === 'boolean' ? ['True', 'False'] : shuffle([correct, ...incorrect]);
  return {
    id: `q_${Date.now()}_${questionSeq++}`,
    category: decodeHtml(raw.category),
    type: raw.type,
    difficulty: raw.difficulty,
    question: decodeHtml(raw.question),
    correctAnswer: correct,
    answers
  };
}

/** Build a local fallback set matching the requested config as closely as possible. */
function localFallback(config: QuizConfig): Question[] {
  let pool = [...LOCAL_QUESTIONS];
  if (config.difficulty !== 'any') {
    const filtered = pool.filter((q) => q.difficulty === config.difficulty);
    if (filtered.length) pool = filtered;
  }
  if (config.type !== 'any') {
    const filtered = pool.filter((q) => q.type === config.type);
    if (filtered.length) pool = filtered;
  }
  return shuffle(pool)
    .slice(0, config.amount)
    .map(normalize);
}

export interface FetchResult {
  questions: Question[];
  offline: boolean;
}

async function fetchJson<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}

/** Request a fresh session token from the API. */
async function requestToken(): Promise<string | null> {
  try {
    const data = await fetchJson<{ response_code: number; token: string }>(
      `${API_BASE}/api_token.php?command=request`
    );
    if (data.response_code === RC_SUCCESS && data.token) {
      await saveSessionToken(data.token);
      return data.token;
    }
  } catch {
    /* ignore — caller falls back to no token */
  }
  return null;
}

/** Reset an existing token so its question pool becomes available again. */
async function resetToken(token: string): Promise<string | null> {
  try {
    const data = await fetchJson<{ response_code: number; token: string }>(
      `${API_BASE}/api_token.php?command=reset&token=${encodeURIComponent(token)}`
    );
    if (data.response_code === RC_SUCCESS) return token;
  } catch {
    /* ignore */
  }
  return null;
}

/** Return the stored token, requesting a new one if none exists. */
async function ensureToken(): Promise<string | null> {
  const existing = await loadSessionToken();
  if (existing) return existing;
  return requestToken();
}

/**
 * Fetch questions from Open Trivia DB, falling back to the local bank on any
 * failure so the quiz can always start.
 */
export async function fetchQuestions(config: QuizConfig): Promise<FetchResult> {
  const baseParams = new URLSearchParams({ amount: String(config.amount) });
  if (config.categoryId > 0) baseParams.set('category', String(config.categoryId));
  if (config.difficulty !== 'any') {
    baseParams.set('difficulty', config.difficulty as Difficulty);
  }
  if (config.type !== 'any') baseParams.set('type', config.type);

  interface ApiResponse {
    response_code: number;
    results: RawQuestion[];
  }

  const call = async (token: string | null): Promise<ApiResponse> => {
    const params = new URLSearchParams(baseParams);
    if (token) params.set('token', token);
    return fetchJson<ApiResponse>(`${API_BASE}/api.php?${params.toString()}`);
  };

  try {
    let token = await ensureToken();
    let data = await call(token);

    // Token exhausted — reset it and retry once with the freed-up pool.
    if (data.response_code === RC_TOKEN_EMPTY && token) {
      const reset = await resetToken(token);
      if (reset) data = await call(reset);
    }

    // Token not found/expired — request a new one and retry once.
    if (data.response_code === RC_TOKEN_NOT_FOUND) {
      await clearSessionToken();
      token = await requestToken();
      data = await call(token);
    }

    if (data.response_code !== RC_SUCCESS || !data.results?.length) {
      throw new Error(`API response_code ${data.response_code}`);
    }
    return { questions: data.results.map(normalize), offline: false };
  } catch {
    return { questions: localFallback(config), offline: true };
  }
}

export function categoryName(id: number): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? 'Any Category';
}
