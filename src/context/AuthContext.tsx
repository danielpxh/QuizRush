import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  type AuthUser,
  isBackendConfigured,
  login as apiLogin,
  register as apiRegister,
  submitScore,
  toScorePayload,
} from '../services/backend';
import { clearAuth, loadAuth, saveAuth } from '../services/storage';
import type { QuizResult } from '../types/quiz';

interface AuthContextValue {
  /** Whether a backend URL is configured at all. */
  backendEnabled: boolean;
  /** The signed-in user, or null when signed out. */
  user: AuthUser | null;
  /** True while the stored session is being restored on startup. */
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    email: string,
    displayName: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  /** Push a finished quiz to the backend if signed in. Best-effort. */
  syncResult: (result: QuizResult) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const backendEnabled = isBackendConfigured();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  // Restore a stored session on startup.
  useEffect(() => {
    void (async () => {
      if (backendEnabled) {
        const stored = await loadAuth();
        if (stored) {
          setUser(stored.user);
          setToken(stored.accessToken);
        }
      }
      setInitializing(false);
    })();
  }, [backendEnabled]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiLogin({ email, password });
    await saveAuth(res);
    setUser(res.user);
    setToken(res.accessToken);
  }, []);

  const register = useCallback(
    async (email: string, displayName: string, password: string) => {
      const res = await apiRegister({ email, displayName, password });
      await saveAuth(res);
      setUser(res.user);
      setToken(res.accessToken);
    },
    [],
  );

  const logout = useCallback(async () => {
    await clearAuth();
    setUser(null);
    setToken(null);
  }, []);

  const syncResult = useCallback(
    async (result: QuizResult) => {
      // Only standard/daily results are worth syncing; practice is local-only.
      if (!token || result.config.mode === 'practice') return;
      try {
        await submitScore(token, toScorePayload(result));
      } catch {
        // Offline-first: a failed sync is non-fatal; the result stays local.
      }
    },
    [token],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      backendEnabled,
      user,
      initializing,
      login,
      register,
      logout,
      syncResult,
    }),
    [backendEnabled, user, initializing, login, register, logout, syncResult],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
