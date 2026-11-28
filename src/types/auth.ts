export type AuthStorageMode = 'localStorage' | 'sessionStorage';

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

export interface LoginResult {
  ok: boolean;
  error?: string;
}

export interface LoginUserResponse {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: string;
  roleLabel: string;
}
