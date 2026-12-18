import type { Category, Difficulty, Question, QuizConfig } from '../types/quiz';
import { LOCAL_QUESTIONS, type RawQuestion } from '../data/localQuestions';
import downloadedQuestions from '../data/offlineQuestions.json';
import {
  clearSessionToken,
  loadSessionToken,
  saveSessionToken
} from './storage';
import {
  fetchQuestionsFromBackend,
  isBackendConfigured,
} from './backend';
import { applyFixes, correctedCategory, isHidden } from './questionFixes';
import { generateMathQuestions } from './mathQuestions';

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

/** Decode HTML entities returned by the OpenTDB API (e.g. &quot; &#039;). */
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

/**
 * Normalize a question returned by the QuizRush backend.
 * The backend already HTML-decoded the text at seed time, so no second pass.
 */
function normalizeBackend(raw: {
  id: string;
  categoryName: string;
  type: string;
  difficulty: string;
  question: string;
  correctAnswer: string;
  incorrectAnswers: string[];
}): Question {
  const answers =
    raw.type === 'boolean'
      ? ['True', 'False']
      : shuffle([raw.correctAnswer, ...raw.incorrectAnswers]);
  return {
    id: `bq_${raw.id}`,
    category: raw.categoryName,
    type: raw.type as 'multiple' | 'boolean',
    difficulty: raw.difficulty as Difficulty,
    question: raw.question,
    correctAnswer: raw.correctAnswer,
    answers,
  };
}

/** Build a local fallback set matching the requested config as closely as possible. */
function localFallback(config: QuizConfig): Question[] {
  // The chosen category is never relaxed: with no offline questions for it we
  // return nothing rather than serve another subject.
  // Built-in questions plus those saved by server/import-questions/import-questions.mjs.
  const known = new Set(LOCAL_QUESTIONS.map((q) => q.question));
  let pool = [
    ...LOCAL_QUESTIONS,
    ...(downloadedQuestions as RawQuestion[]).filter((q) => !known.has(q.question)),
  ]
    .filter((q) => !isHidden(q.question))
    .map((q) => ({ ...q, category: correctedCategory(q.question, q.category) }));
  if (config.categoryId > 0) {
    const category = categoryName(config.categoryId);
    pool = pool.filter((q) => q.category === category);
  }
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

/** The category name the player picked, or undefined for "Any Category". */
function chosenCategory(config: QuizConfig): string | undefined {
  return config.categoryId > 0 ? categoryName(config.categoryId) : undefined;
}

/** A key that groups questions sharing the same category/difficulty/type. */
function poolKey(config: QuizConfig): string {
  return `${config.categoryId}|${config.difficulty}|${config.type}`;
}

/**
 * In-memory pool of pre-fetched, already-normalized questions keyed by config.
 * Serving replays from here avoids hitting any source on quick restarts
 * ("Play again") and lets us prefetch the next batch in the background.
 */
const questionPool = new Map<string, Question[]>();
/** Tracks an in-flight prefetch per key so we never stack duplicate requests. */
const prefetchInFlight = new Map<string, Promise<void>>();
/**
 * Bumped by clearQuestionCache. A prefetch job captures the epoch at start and
 * discards its write when the cache has been cleared mid-flight, so a stale
 * batch can never pollute the pool of a subsequent fetch cycle (or test).
 */
let poolEpoch = 0;

/**
 * How many questions to request per network call.
 * OpenTDB allows max 50; we use 50 to stay within that limit and minimise
 * the number of calls we make.
 */
const BATCH_SIZE = 50;
/** OpenTDB allows ~one request every 5s; back off a bit above that. */
const RATE_LIMIT_BACKOFF_MS = 5500;
const MAX_RATE_LIMIT_RETRIES = 1; // fail fast — backend DB is the primary anyway

/** Raw OpenTDB API call for a batch, applying the session token. */
async function callOpenTDB(config: QuizConfig, amount: number): Promise<ApiResponse> {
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
 * Fetch a batch from OpenTDB, transparently handling token exhaustion/expiry
 * and rate limiting (with backoff + retry). Returns normalized questions.
 * Throws on unrecoverable failure so the caller can fall back further.
 */
async function fetchBatchFromOpenTDB(config: QuizConfig, amount: number): Promise<Question[]> {
  for (let attempt = 0; attempt <= MAX_RATE_LIMIT_RETRIES; attempt++) {
    try {
      let data = await callOpenTDB(config, amount);

      if (data.response_code === RC_TOKEN_EMPTY) {
        const existing = await loadSessionToken();
        if (existing) {
          await resetToken(existing);
          data = await callOpenTDB(config, amount);
        }
      }

      if (data.response_code === RC_TOKEN_NOT_FOUND) {
        await clearSessionToken();
        await requestToken();
        data = await callOpenTDB(config, amount);
      }

      if (data.response_code === RC_RATE_LIMIT) throw new RateLimitError();

      if (data.response_code === RC_NO_RESULTS) {
        if (amount > 1) return fetchBatchFromOpenTDB(config, Math.max(1, Math.floor(amount / 2)));
        throw new Error('no results');
      }

      if (data.response_code !== RC_SUCCESS || !data.results?.length) {
        throw new Error(`API response_code ${data.response_code}`);
      }

      return applyFixes(data.results.map(normalize), chosenCategory(config));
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

/**
 * Try to fill `amount` questions from the QuizRush backend database.
 * Returns an empty array (not throws) on any failure so callers fall through.
 */
async function fetchFromBackend(config: QuizConfig, amount: number): Promise<Question[]> {
  if (!isBackendConfigured()) return [];
  try {
    const rows = await fetchQuestionsFromBackend(
      amount,
      config.categoryId,
      config.difficulty === 'any' ? 'any' : (config.difficulty as string),
      config.type === 'any' ? 'any' : config.type,
    );
    if (!rows.length) return [];
    return applyFixes(rows.map(normalizeBackend), chosenCategory(config));
  } catch {
    return [];
  }
}
/** Fill the pool for a config in the background (best-effort, deduplicated). */
function prefetch(config: QuizConfig): void {
  const key = poolKey(config);
  if (prefetchInFlight.has(key)) return;
  const have = questionPool.get(key)?.length ?? 0;
  if (have >= BATCH_SIZE) return;

  const epoch = poolEpoch;
  const job = (async () => {
    // Try backend first, then OpenTDB.
    let qs = await fetchFromBackend(config, BATCH_SIZE);
    if (!qs.length) {
      qs = await fetchBatchFromOpenTDB(config, BATCH_SIZE).catch(() => []);
    }
    // Cache was cleared while this batch was in flight — drop the stale write.
    if (epoch !== poolEpoch || !qs.length) return;
    const existing = questionPool.get(key) ?? [];
    const queued = new Set(existing.map((q) => q.question));
    questionPool.set(key, [...existing, ...qs.filter((q) => !queued.has(q.question))]);
  })()
    .catch(() => undefined)
    .finally(() => prefetchInFlight.delete(key));

  prefetchInFlight.set(key, job);
}

/**
 * Fetch questions for a quiz.
 *
 * Priority:
 *   1. In-memory pool (zero network, fastest)
 *   2. QuizRush backend DB  (no OpenTDB rate limit)
 *   3. OpenTDB directly     (client IP limit, with backoff)
 *   4. Local fallback bank  (always works, offline-safe)
 */
async function fetchStoredQuestions(config: QuizConfig): Promise<FetchResult> {
  const key = poolKey(config);
  const pooled = questionPool.get(key) ?? [];

  // 1. Serve from pool when we have enough already.
  if (pooled.length >= config.amount) {
    const served = pooled.slice(0, config.amount);
    questionPool.set(key, pooled.slice(config.amount));
    prefetch(config); // top the pool back up for next time
    return { questions: served, offline: false };
  }

  // 2. Try backend DB (no rate limit, decodes HTML at seed time).
  const backendQs = await fetchFromBackend(config, Math.max(config.amount, BATCH_SIZE));
  if (backendQs.length >= config.amount) {
    const served = backendQs.slice(0, config.amount);
    questionPool.set(key, [...pooled, ...backendQs.slice(config.amount)]);
    return { questions: served, offline: false };
  }

  // 3. Try OpenTDB directly — either backend returned nothing or fewer than
  // requested (e.g. only 3 boolean questions exist in a niche category).
  // Combine what the backend gave with OpenTDB results to hit the target.
  try {
    const still = config.amount - backendQs.length;
    const amount = Math.max(still, BATCH_SIZE);
    const batch = await fetchBatchFromOpenTDB(config, amount);
    const combined = [...pooled, ...backendQs, ...batch];
    const served = combined.slice(0, config.amount);
    questionPool.set(key, combined.slice(config.amount));
    return { questions: served, offline: false };
  } catch {
    // 4. Local fallback — combine whatever the backend gave with the local bank.
    const combined = [...pooled, ...backendQs, ...localFallback(config)];
    if (combined.length > 0) {
      questionPool.set(key, []);
      return { questions: combined.slice(0, config.amount), offline: true };
    }
    return { questions: localFallback(config), offline: true };
  }
}

/** The Mathematics category (Open Trivia DB id 19). */
const MATH_CATEGORY_ID = 19;
/** Share of a Mathematics quiz made of generated sums. The rest comes from the question bank. */
const MATH_GENERATED_SHARE = 0.7;

/**
 * Fetch questions for a quiz.
 *
 * Mathematics is mostly generated: the question banks hold few real maths
 * questions and many about mathematicians, so players got history instead of
 * sums. Generated questions work offline and are always right.
 * Every other category comes from the stored banks (see fetchStoredQuestions).
 */
export async function fetchQuestions(config: QuizConfig): Promise<FetchResult> {
  if (config.categoryId !== MATH_CATEGORY_ID) return fetchStoredQuestions(config);

  const options = { difficulty: config.difficulty, type: config.type };
  const wanted = Math.max(1, Math.round(config.amount * MATH_GENERATED_SHARE));
  const fromBank = config.amount - wanted;

  let stored: FetchResult = { questions: [], offline: false };
  if (fromBank > 0) {
    stored = await fetchStoredQuestions({ ...config, amount: fromBank }).catch(() => stored);
  }

  const generated = generateMathQuestions(config.amount - stored.questions.length, options);
  return {
    questions: shuffle([...stored.questions, ...generated]).slice(0, config.amount),
    offline: stored.questions.length > 0 && stored.offline,
  };
}

/** Warm the pool for a config ahead of play (e.g. from the Home screen). */
export function warmQuestions(config: QuizConfig): void {
  prefetch(config);
}

/** Clear the in-memory question pool (used by tests and manual refresh). */
export function clearQuestionCache(): void {
  poolEpoch++;
  questionPool.clear();
  prefetchInFlight.clear();
}

export function categoryName(id: number): string {
  return CATEGORIES.find((c) => c.id === id)?.name ?? 'Any Category';
}
