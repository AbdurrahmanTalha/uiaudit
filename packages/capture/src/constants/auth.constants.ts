export const AUTH_DIR = '.uiaudit/auth';
export const AUTH_GITIGNORE_ENTRY = '.uiaudit/auth/';
export const AUTH_GITIGNORE_COVERING_ENTRIES = ['.uiaudit', '.uiaudit/', '.uiaudit/auth', '.uiaudit/auth/'];
export const SESSION_FILE_MODE = 0o600;
export const LOGIN_TIMEOUT_MS = 5 * 60 * 1000;
export const LOGIN_POLL_INTERVAL_MS = 1000;
export const LOGGED_IN_SELECTOR_TIMEOUT_MS = 3000;
export const DURATION_UNIT_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};
