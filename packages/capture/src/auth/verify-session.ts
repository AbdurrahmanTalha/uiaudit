import type { Browser } from 'playwright';
import type { IAuthProfile } from '@uiaudit/core';
import { gotoAndSettle } from '../browser/index.js';
import { DEFAULT_TIMEOUT_MS } from '../constants/index.js';
import type { IAuthRuntimeOptions, ISessionData } from '../types/index.js';
import { isLoggedIn } from './logged-in-check.js';
import { openSessionContext } from './session-context.js';

export const verificationUrlFor = (profile: IAuthProfile, options: IAuthRuntimeOptions): string | undefined =>
  options.verifyUrl ?? options.baseUrl ?? (profile.loginUrl && /^https?:/i.test(profile.loginUrl) ? profile.loginUrl : undefined);

export const verifySession = async (
  browser: Browser,
  profile: IAuthProfile,
  session: ISessionData,
  options: IAuthRuntimeOptions,
): Promise<boolean> => {
  const url = verificationUrlFor(profile, options);
  if (!url) return true;
  const context = await openSessionContext(browser, { baseURL: options.baseUrl, ignoreHTTPSErrors: true }, session);
  try {
    const page = await context.newPage();
    await gotoAndSettle(page, url, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
    return await isLoggedIn(page, profile, options.baseUrl);
  } catch {
    return false;
  } finally {
    await context.close().catch(() => undefined);
  }
};
