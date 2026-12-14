import type { IAuthProfile } from '@uiaudit/core';
import type { Browser } from 'playwright';
import type { IAuthRuntimeOptions, IResolvedSession } from '../types/index';
import { parseDuration } from '../utils/index';
import { AuthExpiredError, expiredSessionMessage, missingSessionMessage } from './auth-expired-error';
import { runSetup } from './run-setup';
import { decodeSession, readSessionFile, sessionFilePath } from './session-file';
import { verifySession } from './verify-session';

const isFresh = (ageMs: number, maxAge: string | undefined): boolean =>
  maxAge === undefined || ageMs <= parseDuration(maxAge);

export const loadStoredSession = async (
  profileName: string,
  profile: IAuthProfile,
  options: IAuthRuntimeOptions,
): Promise<IResolvedSession | null> => {
  const env = options.env ?? process.env;
  const encoded = profile.storageStateEnv ? env[profile.storageStateEnv] : undefined;

  if (encoded) {
    return { profile: profileName, source: 'env', data: decodeSession(encoded) };
  }

  const stored = await readSessionFile(sessionFilePath(options.cwd, profileName));

  if (stored && isFresh(stored.ageMs, profile.maxAge)) {
    return { profile: profileName, source: 'file', data: stored.data };
  }

  return null;
};

const loadOrCreateSession = async (
  browser: Browser,
  profileName: string,
  profile: IAuthProfile,
  options: IAuthRuntimeOptions,
): Promise<IResolvedSession> => {
  const stored = await loadStoredSession(profileName, profile, options);

  if (stored) {
    return stored;
  }

  if (!profile.setup) {
    throw new AuthExpiredError(profileName, missingSessionMessage(profileName));
  }

  return { profile: profileName, source: 'setup', data: await runSetup(browser, profileName, profile, options) };
};

export const resolveSession = async (
  browser: Browser,
  profileName: string,
  profile: IAuthProfile,
  options: IAuthRuntimeOptions,
): Promise<IResolvedSession> => {
  const initial = await loadOrCreateSession(browser, profileName, profile, options);

  if (await verifySession(browser, profile, initial.data, options)) {
    return initial;
  }

  if (profile.setup && initial.source !== 'setup') {
    const refreshed = await runSetup(browser, profileName, profile, options);

    if (await verifySession(browser, profile, refreshed, options)) {
      return { profile: profileName, source: 'setup', data: refreshed };
    }
  }

  throw new AuthExpiredError(profileName, expiredSessionMessage(profileName));
};
