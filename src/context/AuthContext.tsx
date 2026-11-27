import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  AUTH_SESSION_STORAGE_KEY,
  clearMockAuthSession,
  readMockAuthSession,
  saveMockAuthSession,
  validateMockCredentials,
  type MockAuthSession,
  type MockAuthUser,
} from '../utils/authUtils';

interface LoginResult {
  ok: boolean;
  error?: string;
}

interface AuthContextValue {
  session: MockAuthSession | null;
  user: MockAuthUser | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string, rememberMe: boolean) => Promise<LoginResult>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Synchronously hydrate from sessionStorage/localStorage so direct URL visits
  // to /admin/* never flicker or flash protected content before redirecting.
  const [session, setSession] = useState<MockAuthSession | null>(() => readMockAuthSession());

  // Sync persistent login/logout across browser tabs
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === null || event.key === AUTH_SESSION_STORAGE_KEY) {
        setSession(readMockAuthSession());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = useCallback(
    async (identifier: string, password: string, rememberMe: boolean): Promise<LoginResult> => {
      // Short simulated delay for clear loading feedback in the login form
      await new Promise((resolve) => window.setTimeout(resolve, 320));

      if (!validateMockCredentials(identifier, password)) {
        return {
          ok: false,
          error: 'Invalid username or password.',
        };
      }

      const nextSession = saveMockAuthSession(rememberMe);
      setSession(nextSession);
      return { ok: true };
    },
    []
  );

  const logout = useCallback(() => {
    clearMockAuthSession();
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
