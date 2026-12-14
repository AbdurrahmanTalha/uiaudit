import type { IAuthProfile, IUiauditConfig } from '@uiaudit/core';
import type { Page } from 'playwright';
import { launchBrowser, waitForQuiet } from '../browser/index';
import { LOGIN_POLL_INTERVAL_MS, LOGIN_TIMEOUT_MS } from '../constants/index';
import type { IAuthCheckResult, IAuthLoginResult, IAuthRuntimeOptions, IResolvedSession } from '../types/index';
import { parseDuration, resolveAgainst } from '../utils/index';
import { missingSessionMessage } from './auth-expired-error';
import { ensureAuthGitignore } from './gitignore';
import { isLoggedIn } from './logged-in-check';
import { profileFromConfig } from './profiles';
import { loadStoredSession } from './resolve-session';
import { captureSessionData, openSessionContext } from './session-context';
import { deleteSessionFile, encodeSession, readSessionFile, sessionFilePath, writeSessionFile } from './session-file';
import { verifySession } from './verify-session';

const loginStartUrl = (profile: IAuthProfile, config: IUiauditConfig): string => {
  const start = profile.loginUrl ?? config.baseUrl;

  if (!start) {
    throw new Error('Set auth.profiles.<name>.loginUrl or baseUrl so the login page can be opened.');
  }

  return resolveAgainst(start, config.baseUrl);
};

const waitUntilLoggedIn = async (
  page: Page,
  profile: IAuthProfile,
  baseUrl: string | undefined,
  timeoutMs: number,
): Promise<void> => {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (!page.isClosed() && (await isLoggedIn(page, profile, baseUrl).catch(() => false))) {
      return;
    }

    if (page.isClosed()) {
      throw new Error('The login window was closed before logging in.');
    }

    await page.waitForTimeout(LOGIN_POLL_INTERVAL_MS);
  }

  throw new Error('Timed out waiting for login.');
};

export const authLogin = async (
  profileName: string,
  config: IUiauditConfig,
  cwd: string,
  options: Partial<IAuthRuntimeOptions> = {},
): Promise<IAuthLoginResult> => {
  const profile = profileFromConfig(config, profileName);
  const browser = await launchBrowser(options.headless ?? false);

  try {
    const context = await openSessionContext(browser, { baseURL: config.baseUrl, viewport: null }, null);
    const page = await context.newPage();

    await page.goto(loginStartUrl(profile, config));
    await waitUntilLoggedIn(page, profile, config.baseUrl, options.timeoutMs ?? LOGIN_TIMEOUT_MS);
    await waitForQuiet(page);

    const path = sessionFilePath(cwd, profileName);

    await writeSessionFile(path, await captureSessionData(context, profile.persistSessionStorage));
    await ensureAuthGitignore(cwd);

    return { profile: profileName, path };
  } finally {
    await browser.close();
  }
};

const describeStatus = (profileName: string, session: IResolvedSession, valid: boolean): string =>
  valid
    ? `Session for '${profileName}' is valid (from ${session.source}).`
    : `Session for '${profileName}' is not logged in. Run \`uiaudit auth login ${profileName}\`.`;

const sessionTiming = async (cwd: string, profileName: string, profile: IAuthProfile, session: IResolvedSession) => {
  if (session.source !== 'file') {
    return { ageMs: null, expiresInMs: null };
  }

  const stored = await readSessionFile(sessionFilePath(cwd, profileName));
  const ageMs = stored?.ageMs ?? null;
  const expiresInMs = ageMs !== null && profile.maxAge ? parseDuration(profile.maxAge) - ageMs : null;

  return { ageMs, expiresInMs };
};

export const authCheck = async (
  profileName: string,
  config: IUiauditConfig,
  cwd: string,
  options: Partial<IAuthRuntimeOptions> = {},
): Promise<IAuthCheckResult> => {
  const profile = profileFromConfig(config, profileName);
  const runtime: IAuthRuntimeOptions = { cwd, baseUrl: config.baseUrl, ...options };
  const session = await loadStoredSession(profileName, profile, runtime);

  if (!session) {
    return {
      profile: profileName,
      ok: false,
      source: null,
      ageMs: null,
      expiresInMs: null,
      message: missingSessionMessage(profileName),
    };
  }

  const browser = await launchBrowser();

  try {
    const valid = await verifySession(browser, profile, session.data, runtime);
    const timing = await sessionTiming(cwd, profileName, profile, session);

    return {
      profile: profileName,
      ok: valid,
      source: session.source,
      ...timing,
      message: describeStatus(profileName, session, valid),
    };
  } finally {
    await browser.close();
  }
};

export const authExport = async (profileName: string, config: IUiauditConfig, cwd: string): Promise<string> => {
  profileFromConfig(config, profileName);

  const stored = await readSessionFile(sessionFilePath(cwd, profileName));

  if (!stored) {
    throw new Error(missingSessionMessage(profileName));
  }

  return encodeSession(stored.data);
};

export const authLogout = async (profileName: string, config: IUiauditConfig, cwd: string): Promise<boolean> => {
  profileFromConfig(config, profileName);

  return deleteSessionFile(sessionFilePath(cwd, profileName));
};
