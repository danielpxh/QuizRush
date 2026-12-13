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
  type UpdateProfilePayload,
  isBackendConfigured,
  login as apiLogin,
  register as apiRegister,
  updateProfile as apiUpdateProfile,
  forgotPassword as apiForgotPassword,
  resetPassword as apiResetPassword,
  revokeAllSessions as apiRevokeAllSessions,
  parseGoogleCallback,
  submitScore,
  toScorePayload,
} from '../services/backend';
import { clearAuth, loadAuth, saveAuth } from '../services/storage';
import type { QuizResult } from '../types/quiz';

interface AuthContextValue {
  backendEnabled: boolean;
  user: AuthUser | null;
  initializing: boolean;
  token: string | null;
  /** identifier = email address OR display name */
  login: (identifier: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (email: string, displayName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  /** Revoke all sessions server-side then log out locally. */
  logoutAllDevices: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (token: string, password: string) => Promise<void>;
  /** Call this from the /auth/callback page after Google OAuth redirect. */
  handleGoogleCallback: (search: string) => Promise<boolean>;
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

  const login = useCallback(async (identifier: string, password: string, rememberMe = true) => {
    const res = await apiLogin({ identifier, password });
    if (rememberMe) await saveAuth(res);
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

  const forgotPassword = useCallback(async (email: string): Promise<string> => {
    const res = await apiForgotPassword(email);
    return res.message;
  }, []);

  const resetPassword = useCallback(async (token: string, password: string): Promise<void> => {
    await apiResetPassword(token, password);
  }, []);

  const handleGoogleCallback = useCallback(async (search: string): Promise<boolean> => {
    const res = parseGoogleCallback(search);
    if (!res) return false;
    await saveAuth(res);
    setUser(res.user);
    setToken(res.accessToken);
    return true;
  }, []);

  const logout = useCallback(async () => {
    await clearAuth();
    setUser(null);
    setToken(null);
  }, []);

  const logoutAllDevices = useCallback(async () => {
    // Best-effort server revocation — still clears locally even if the call fails.
    if (token) {
      try { await apiRevokeAllSessions(token); } catch { /* offline-safe */ }
    }
    await clearAuth();
    setUser(null);
    setToken(null);
  }, [token]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload) => {
      if (!token) throw new Error('Not signed in');
      const res = await apiUpdateProfile(token, payload);
      await saveAuth(res);
      setUser(res.user);
      setToken(res.accessToken);
    },
    [token],
  );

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
      token,
      login,
      register,
      logout,
      logoutAllDevices,
      updateProfile,
      forgotPassword,
      resetPassword,
      handleGoogleCallback,
      syncResult,
    }),
    [backendEnabled, user, initializing, token, login, register, logout, logoutAllDevices, updateProfile, forgotPassword, resetPassword, handleGoogleCallback, syncResult],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
