/**
 * Demonstration Mock Admin Credentials — Pradeshik Khabar
 *
 * SECURITY DISCLAIMER:
 * These credentials are stored directly in frontend source code strictly for
 * client-side demonstration purposes. They are publicly visible in the browser
 * bundle and DO NOT provide real security or protect sensitive data.
 * Production authentication MUST be implemented with a secure backend service,
 * hashed passwords, and server-verified sessions/tokens.
 */

export const MOCK_ADMIN_CREDENTIALS = {
  username: 'admin',
  email: 'admin@pradeshikkhabar.com',
  password: 'Admin@123',
} as const;

export const MOCK_ADMIN_USER = {
  username: MOCK_ADMIN_CREDENTIALS.username,
  email: MOCK_ADMIN_CREDENTIALS.email,
  displayName: 'Pradeshik Khabar Admin',
  roleLabel: 'Administrator',
} as const;
