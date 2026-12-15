import type { QuizResult } from '../types/quiz';

/**
 * Thin typed client for the QuizRush NestJS API. The base URL is configured
 * via VITE_API_BASE_URL; when it's unset the app runs fully local (no backend).
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? '';

export function isBackendConfigured(): boolean {
  return API_BASE_URL.length > 0;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  bestScore: number;
  games: number;
}

export type LeaderboardPeriod = 'all' | 'weekly';

/** Error carrying the HTTP status so callers can branch on it. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  if (!isBackendConfigured()) {
    throw new ApiError(0, 'Backend is not configured');
  }
  const { method = 'GET', body, token, timeoutMs = 10_000 } = opts;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!res.ok) {
      const message = await extractError(res);
      throw new ApiError(res.status, message);
    }
    // 204 No Content or empty body.
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(0, 'Request timed out');
    }
    throw new ApiError(0, 'Network error — is the server running?');
  } finally {
    clearTimeout(timeout);
  }
}

async function extractError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string | string[] };
    if (Array.isArray(data.message)) return data.message.join(', ');
    if (data.message) return data.message;
  } catch {
    /* fall through */
  }
  return `Request failed (${res.status})`;
}

// --- Auth ---

export function register(input: {
  email: string;
  displayName: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', { method: 'POST', body: input });
}

export function login(input: {
  identifier: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', { method: 'POST', body: input });
}

// --- Scores ---

export interface ScorePayload {
  score: number;
  correctCount: number;
  total: number;
  bestStreak: number;
  totalTimeMs: number;
  categoryName: string;
  difficulty: string;
  mode: string;
}

/** Map a local QuizResult to the API's score payload. */
export function toScorePayload(result: QuizResult): ScorePayload {
  return {
    score: result.score,
    correctCount: result.correctCount,
    total: result.total,
    bestStreak: result.bestStreak,
    totalTimeMs: result.totalTimeMs,
    categoryName: result.config.categoryName,
    difficulty: result.config.difficulty,
    mode: result.config.mode ?? 'standard',
  };
}

export function submitScore(
  token: string,
  payload: ScorePayload,
): Promise<{ id: string }> {
  return request<{ id: string }>('/scores', {
    method: 'POST',
    body: payload,
    token,
  });
}

// --- Leaderboard ---

export function fetchLeaderboard(
  period: LeaderboardPeriod,
): Promise<LeaderboardEntry[]> {
  return request<LeaderboardEntry[]>(`/leaderboard?period=${period}`);
}

// --- Questions (served from our DB, not OpenTDB directly) ---

export interface BackendQuestion {
  id: string;
  categoryId: number;
  categoryName: string;
  type: string;
  difficulty: string;
  question: string;
  correctAnswer: string;
  incorrectAnswers: string[];
}

export function fetchQuestionsFromBackend(
  amount: number,
  categoryId: number,
  difficulty: string,
  type: string,
): Promise<BackendQuestion[]> {
  const params = new URLSearchParams({
    amount: String(amount),
    categoryId: String(categoryId),
    difficulty,
    type,
  });
  // Short timeout — if the backend is slow/down we want to fall through to
  // OpenTDB or the local bank quickly, not block the user for 10 seconds.
  return request<BackendQuestion[]>(`/questions?${params.toString()}`, { timeoutMs: 3000 });
}

// --- Profile update ---

export interface UpdateProfilePayload {
  displayName?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
  avatarUrl?: string;
}

export function updateProfile(
  token: string,
  payload: UpdateProfilePayload,
): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/me', {
    method: 'PATCH',
    body: payload,
    token,
  });
}

// --- Shared results (public shareable snapshots) ---

export interface SharedResultPayload {
  score: number;
  correctCount: number;
  total: number;
  bestStreak: number;
  totalTimeMs: number;
  categoryName: string;
  difficulty: string;
  mode: string;
  displayName?: string;
}

export interface SharedResultData extends SharedResultPayload {
  id: string;
  createdAt: string;
}

/** Save a public snapshot and return its UUID. No auth required. */
export function createSharedResult(
  payload: SharedResultPayload,
): Promise<{ id: string }> {
  return request<{ id: string }>('/scores/share', {
    method: 'POST',
    body: payload,
  });
}

/** Fetch a snapshot by UUID (used by the in-app share page). */
export function getSharedResult(id: string): Promise<SharedResultData> {
  return request<SharedResultData>(`/scores/share/${id}`);
}

// --- Password reset ---

export function forgotPassword(email: string): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: { email },
  });
}

export function resetPassword(
  token: string,
  password: string,
): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/reset-password', {
    method: 'POST',
    body: { token, password },
  });
}

/** Invalidates every active session for the current user (log out all devices). */
export function revokeAllSessions(authToken: string): Promise<{ message: string }> {
  return request<{ message: string }>('/auth/revoke-sessions', {
    method: 'POST',
    token: authToken,
  });
}

// --- Community Packs ---

export interface CommunityPackListItem {
  id: string;
  name: string;
  description: string;
  authorDisplayName: string | null;
  questionCount: number;
  tags: string[];
  downloadCount: number;
  createdAt: string;
}

export interface CommunityPackDetail extends CommunityPackListItem {
  questions: Array<{
    id: string;
    type: 'multiple' | 'boolean';
    difficulty: 'easy' | 'medium' | 'hard';
    question: string;
    correctAnswer: string;
    incorrectAnswers: string[];
  }>;
}

export interface CommunityPacksPage {
  items: CommunityPackListItem[];
  total: number;
}

export interface PublishPackPayload {
  name: string;
  description?: string;
  tags?: string;
  questions: Array<{
    id: string;
    type: 'multiple' | 'boolean';
    difficulty: 'easy' | 'medium' | 'hard';
    question: string;
    correctAnswer: string;
    incorrectAnswers: string[];
  }>;
}

export type CommunityPackSort = 'newest' | 'popular' | 'name' | 'questions';

export function fetchCommunityPacks(params: {
  search?: string;
  tags?: string[];
  sort?: CommunityPackSort;
  minQuestions?: number;
  limit?: number;
  offset?: number;
}): Promise<CommunityPacksPage> {
  const p = new URLSearchParams();
  if (params.search) p.set('search', params.search);
  if (params.tags?.length) p.set('tags', params.tags.join(','));
  if (params.sort) p.set('sort', params.sort);
  if (params.minQuestions) p.set('minQuestions', String(params.minQuestions));
  if (params.limit != null) p.set('limit', String(params.limit));
  if (params.offset != null) p.set('offset', String(params.offset));
  return request<CommunityPacksPage>(`/community-packs?${p.toString()}`);
}

export function fetchCommunityPack(id: string): Promise<CommunityPackDetail> {
  return request<CommunityPackDetail>(`/community-packs/${id}`);
}

export function downloadCommunityPack(id: string): Promise<CommunityPackDetail> {
  return request<CommunityPackDetail>(`/community-packs/${id}/download`, {
    method: 'POST',
  });
}

export function publishCommunityPack(
  token: string,
  payload: PublishPackPayload,
): Promise<CommunityPackDetail> {
  return request<CommunityPackDetail>('/community-packs', {
    method: 'POST',
    body: payload,
    token,
  });
}

export function deleteCommunityPack(
  token: string,
  id: string,
): Promise<void> {
  return request<void>(`/community-packs/${id}`, {
    method: 'DELETE',
    token,
  });
}

// --- Google OAuth ---

/** Kick off server-side Google OAuth flow (web only). */
export function getGoogleAuthUrl(): string {
  return `${API_BASE_URL}/auth/google`;
}

/**
 * Complete the Google OAuth callback. Called by the /auth/callback page
 * after the server redirects back with token + user fields in the query string.
 */
export function parseGoogleCallback(search: string): AuthResponse | null {
  const params = new URLSearchParams(search);
  const token = params.get('token');
  const id = params.get('id');
  const email = params.get('email');
  const displayName = params.get('displayName');
  if (!token || !id || !email || !displayName) return null;
  return { accessToken: token, user: { id, email, displayName } };
}
