import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { AUTH_EXPIRED_EVENT } from '../config/constants';
import { ApiClientError, authApi } from '../services/apiClient';
import type { AuthSession, AuthUser, LoginResult } from '../types/auth';
import {
  AUTH_SESSION_STORAGE_KEY,
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from '../utils/authUtils';

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string, rememberMe: boolean) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => readAuthSession());

  // Sync login/logout across browser tabs and handle 401 session expiration
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === null || event.key === AUTH_SESSION_STORAGE_KEY) {
        setSession(readAuthSession());
      }
    };
    const handleAuthExpired = () => {
      clearAuthSession();
      setSession(null);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    };
  }, []);

  // Verify live backend session on mount
  useEffect(() => {
    if (!session?.isAuthenticated) {
      return;
    }

    let cancelled = false;
    authApi
      .me()
      .then(({ user }) => {
        if (cancelled) return;
        const updated = saveAuthSession(session.rememberMe, user, session.token);
        setSession(updated);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiClientError && err.status === 401) {
          clearAuthSession();
          setSession(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [session?.isAuthenticated]);

  const login = useCallback(
    async (identifier: string, password: string, rememberMe: boolean): Promise<LoginResult> => {
      try {
        const { user, token } = await authApi.login(identifier, password, rememberMe);
        const nextSession = saveAuthSession(rememberMe, user, token);
        setSession(nextSession);
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Invalid username or password.',
        };
      }
    },
    []
  );

  const logout = useCallback(() => {
    authApi.logout().catch(() => {
      // Ignore network errors during logout
    });
    clearAuthSession();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.isAuthenticated),
      login,
      logout,
    }),
    [session, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
