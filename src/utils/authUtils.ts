/**
 * Storage key for the authenticated admin session metadata + bearer token.
 * Passwords are NEVER stored in localStorage or sessionStorage.
 */
export const AUTH_SESSION_STORAGE_KEY = 'pk_admin_session_v1';

type AuthStorageMode = 'localStorage' | 'sessionStorage';

export interface AuthUser {
  id?: string;
  username: string;
  email: string;
  displayName: string;
  role?: string;
  roleLabel: string;
}

export interface AuthSession {
  isAuthenticated: true;
  user: AuthUser;
  token: string;
  rememberMe: boolean;
  loggedInAt: string;
  storageMode: AuthStorageMode;
}

function isValidSessionShape(value: unknown): value is AuthSession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<AuthSession>;
  return (
    candidate.isAuthenticated === true &&
    typeof candidate.token === 'string' &&
    candidate.token.length > 0 &&
    typeof candidate.loggedInAt === 'string' &&
    typeof candidate.rememberMe === 'boolean' &&
    (candidate.storageMode === 'localStorage' || candidate.storageMode === 'sessionStorage') &&
    Boolean(candidate.user) &&
    typeof candidate.user?.username === 'string' &&
    typeof candidate.user?.email === 'string' &&
    typeof candidate.user?.displayName === 'string'
  );
}

function readFromStorage(storage: Storage): AuthSession | null {
  try {
    const raw = storage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidSessionShape(parsed)) {
      return parsed;
    }
    storage.removeItem(AUTH_SESSION_STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function readAuthSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;

  const sessionScoped = readFromStorage(window.sessionStorage);
  if (sessionScoped) return sessionScoped;

  const persistent = readFromStorage(window.localStorage);
  if (persistent) return persistent;

  return null;
}

export function getAuthToken(): string | null {
  return readAuthSession()?.token ?? null;
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
  try {
    window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function saveAuthSession(
  rememberMe: boolean,
  user: AuthUser,
  token: string
): AuthSession {
  const storageMode: AuthStorageMode = rememberMe ? 'localStorage' : 'sessionStorage';
  const session: AuthSession = {
    isAuthenticated: true,
    user,
    token,
    rememberMe,
    loggedInAt: new Date().toISOString(),
    storageMode,
  };

  if (typeof window !== 'undefined') {
    clearAuthSession();
    try {
      const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
      targetStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Fall back to in-memory context state if browser blocks storage
    }
  }

  return session;
}

export function sanitizeAdminRedirectPath(candidate?: string | null): string {
  if (!candidate || typeof candidate !== 'string') {
    return '/admin';
  }
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/admin') || trimmed.startsWith('//')) {
    return '/admin';
  }
  const [pathOnly] = trimmed.split(/[?#]/);
  if (pathOnly === '/admin/login' || pathOnly === '/admin/login/') {
    return '/admin';
  }
  return trimmed;
}
