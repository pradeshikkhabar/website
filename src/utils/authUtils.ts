import { MOCK_ADMIN_CREDENTIALS, MOCK_ADMIN_USER } from '../config/mockCredentials';

/**
 * Storage key for the frontend-only mock admin session.
 * Passwords are NEVER stored in localStorage or sessionStorage.
 */
export const AUTH_SESSION_STORAGE_KEY = 'pk_admin_mock_session_v1';

type AuthStorageMode = 'localStorage' | 'sessionStorage';

export interface MockAuthUser {
  username: string;
  email: string;
  displayName: string;
  roleLabel: string;
}

export interface MockAuthSession {
  isAuthenticated: true;
  user: MockAuthUser;
  rememberMe: boolean;
  loggedInAt: string;
  storageMode: AuthStorageMode;
}

/**
 * Validates username/email and password against frontend demo credentials.
 * Accepts either the mock username or mock email (case-insensitive) paired
 * with the exact mock password.
 */
export function validateMockCredentials(identifier: string, password: string): boolean {
  const normalizedIdentifier = identifier.trim().toLowerCase();
  if (!normalizedIdentifier || !password) {
    return false;
  }

  const matchesIdentifier =
    normalizedIdentifier === MOCK_ADMIN_CREDENTIALS.username.toLowerCase() ||
    normalizedIdentifier === MOCK_ADMIN_CREDENTIALS.email.toLowerCase();

  const matchesPassword = password === MOCK_ADMIN_CREDENTIALS.password;

  return matchesIdentifier && matchesPassword;
}

function isValidSessionShape(value: unknown): value is MockAuthSession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<MockAuthSession>;
  return (
    candidate.isAuthenticated === true &&
    typeof candidate.loggedInAt === 'string' &&
    typeof candidate.rememberMe === 'boolean' &&
    (candidate.storageMode === 'localStorage' || candidate.storageMode === 'sessionStorage') &&
    Boolean(candidate.user) &&
    typeof candidate.user?.username === 'string' &&
    typeof candidate.user?.email === 'string' &&
    typeof candidate.user?.displayName === 'string'
  );
}

function readFromStorage(storage: Storage): MockAuthSession | null {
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

/**
 * Reads an active mock session from sessionStorage or localStorage.
 */
export function readMockAuthSession(): MockAuthSession | null {
  if (typeof window === 'undefined') return null;

  const sessionScoped = readFromStorage(window.sessionStorage);
  if (sessionScoped) return sessionScoped;

  const persistent = readFromStorage(window.localStorage);
  if (persistent) return persistent;

  return null;
}

/**
 * Clears any mock authentication session from both localStorage and sessionStorage.
 */
export function clearMockAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted modes
  }
  try {
    window.sessionStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted modes
  }
}

/**
 * Saves a mock authentication session without storing any password.
 * - rememberMe === true  -> localStorage (persists across browser restarts)
 * - rememberMe === false -> sessionStorage (cleared when browser session closes)
 */
export function saveMockAuthSession(rememberMe: boolean): MockAuthSession {
  const storageMode: AuthStorageMode = rememberMe ? 'localStorage' : 'sessionStorage';
  const session: MockAuthSession = {
    isAuthenticated: true,
    user: {
      username: MOCK_ADMIN_USER.username,
      email: MOCK_ADMIN_USER.email,
      displayName: MOCK_ADMIN_USER.displayName,
      roleLabel: MOCK_ADMIN_USER.roleLabel,
    },
    rememberMe,
    loggedInAt: new Date().toISOString(),
    storageMode,
  };

  if (typeof window !== 'undefined') {
    clearMockAuthSession();
    try {
      const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
      targetStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Fall back to in-memory context state if browser blocks storage
    }
  }

  return session;
}

/**
 * Ensures post-login redirect stays strictly within internal /admin routes
 * and never loops back to /admin/login or redirects to an external URL.
 */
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
