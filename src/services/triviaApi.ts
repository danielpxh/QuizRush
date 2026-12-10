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
 * 3 = token not found, 4 = token empty (all questions used),
 * 5 = rate limited (max one request every 5 seconds).
 */
const RC_SUCCESS = 0;
const RC_NO_RESULTS = 1;
const RC_TOKEN_NOT_FOUND = 3;
const RC_TOKEN_EMPTY = 4;
const RC_RATE_LIMIT = 5;

/** Raised when the API signals a rate limit (HTTP 429 or response_code 5). */
class RateLimitError extends Error {
  constructor() {
    super('rate limited');
    this.name = 'RateLimitError';
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
    id: `q_${questionSeq++}`,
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
    if (res.status === 429) throw new RateLimitError();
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

interface ApiResponse {
  response_code: number;
  results: RawQuestion[];
}

/** A key that groups questions sharing the same category/difficulty/type. */
function poolKey(config: QuizConfig): string {
  return `${config.categoryId}|${config.difficulty}|${config.type}`;
}

/**
 * In-memory pool of pre-fetched, already-normalized questions keyed by config.
 * Serving replays from here avoids hitting the rate-limited API on quick
 * restarts ("Play again") and lets us prefetch the next batch in the background.
 */
const questionPool = new Map<string, Question[]>();
/** Tracks an in-flight prefetch per key so we never stack duplicate requests. */
const prefetchInFlight = new Map<string, Promise<void>>();

/** How many questions to request per network call (over-fetch to fill the pool). */
const BATCH_SIZE = 20;
/** Open Trivia DB allows ~one request every 5s; back off a bit above that. */
const RATE_LIMIT_BACKOFF_MS = 5200;
const MAX_RATE_LIMIT_RETRIES = 2;

/** Raw API call for a batch, applying the session token. */
async function callApi(config: QuizConfig, amount: number): Promise<ApiResponse> {
  const params = new URLSearchParams({ amount: String(amount) });
  if (config.categoryId > 0) params.set('category', String(config.categoryId));
  if (config.difficulty !== 'any') {
    params.set('difficulty', config.difficulty as Difficulty);
  }
  if (config.type !== 'any') params.set('type', config.type);
  const token = await ensureToken();
  if (token) params.set('token', token);
  return fetchJson<ApiResponse>(`${API_BASE}/api.php?${params.toString()}`);
}

/**
 * Fetch a batch from the API, transparently handling token exhaustion/expiry
 * and rate limiting (with backoff + retry). Returns normalized questions.
 * Throws on unrecoverable failure so the caller can fall back offline.
 */
async function fetchBatch(config: QuizConfig, amount: number): Promise<Question[]> {
  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
    try {
      let data = await callApi(config, amount);

      if (data.response_code === RC_TOKEN_EMPTY) {
        const existing = await loadSessionToken();
        if (existing) {
          await resetToken(existing);
          data = await callApi(config, amount);
        }
      }

      if (data.response_code === RC_TOKEN_NOT_FOUND) {
        await clearSessionToken();
        await requestToken();
        data = await callApi(config, amount);
      }

      if (data.response_code === RC_RATE_LIMIT) throw new RateLimitError();

      if (data.response_code === RC_NO_RESULTS) {
        // Not enough questions for these filters — retry smaller before failing.
        if (amount > 1) return fetchBatch(config, Math.max(1, Math.floor(amount / 2)));
        throw new Error('no results');
      }

      if (data.response_code !== RC_SUCCESS || !data.results?.length) {
        throw new Error(`API response_code ${data.response_code}`);
      }

      return data.results.map(normalize);
    } catch (err) {
      if (err instanceof RateLimitError && attempt < MAX_RATE_LIMIT_RETRIES) {
        await delay(RATE_LIMIT_BACKOFF_MS);
        continue;
      }
      throw err;
    }
  }
  throw new Error('exhausted retries');
}

/** Fill the pool for a config in the background (best-effort, deduplicated). */
function prefetch(config: QuizConfig): void {
  const key = poolKey(config);
  if (prefetchInFlight.has(key)) return;
  const have = questionPool.get(key)?.length ?? 0;
  if (have >= BATCH_SIZE) return;

  const job = fetchBatch(config, BATCH_SIZE)
    .then((qs) => {
      const existing = questionPool.get(key) ?? [];
      questionPool.set(key, [...existing, ...qs]);
    })
    .catch(() => undefined)
    .finally(() => prefetchInFlight.delete(key));

  prefetchInFlight.set(key, job);
}

/**
 * Fetch questions for a quiz. Serves from the in-memory pool first; on a miss
 * it fetches a batch (with rate-limit backoff), serves the requested amount,
 * keeps the remainder pooled, and schedules a background refill. Falls back to
 * the local bank on any unrecoverable failure so a quiz can always start.
 */
export async function fetchQuestions(config: QuizConfig): Promise<FetchResult> {
  const key = poolKey(config);
  const pooled = questionPool.get(key) ?? [];

  // Serve from the pool when we have enough already.
  if (pooled.length >= config.amount) {
    const served = pooled.slice(0, config.amount);
    questionPool.set(key, pooled.slice(config.amount));
    prefetch(config); // top the pool back up for next time
    return { questions: served, offline: false };
  }

  try {
    const amount = Math.max(config.amount, BATCH_SIZE);
    const batch = await fetchBatch(config, amount);
    const combined = [...pooled, ...batch];
    const served = combined.slice(0, config.amount);
    questionPool.set(key, combined.slice(config.amount));
    return { questions: served, offline: false };
  } catch {
    // If the pool has *some* questions, use them before going fully offline.
    if (pooled.length > 0) {
      questionPool.set(key, []);
      const served = [...pooled, ...localFallback(config)].slice(0, config.amount);
      return { questions: served, offline: true };
    }
    return { questions: localFallback(config), offline: true };
  }
}

/** Warm the pool for a config ahead of play (e.g. from the Home screen). */
export function warmQuestions(config: QuizConfig): void {
  prefetch(config);
}

/** Clear the in-memory question pool (used by tests and manual refresh). */
export function clearQuestionCache(): void {
  questionPool.clear();
  prefetchInFlight.clear();
}

export function categoryName(id: number): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? 'Any Category';
}
