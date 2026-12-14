import type { IAuthProfile } from '@uiaudit/core';
import type { Page } from 'playwright';
import { LOGGED_IN_SELECTOR_TIMEOUT_MS } from '../constants/index';
import { samePath } from '../utils/index';

export const isOnLoginUrl = (pageUrl: string, profile: IAuthProfile, baseUrl?: string): boolean => {
  if (!profile.loginUrl || !/^https?:/i.test(pageUrl)) {
    return false;
  }

  return samePath(pageUrl, new URL(profile.loginUrl, baseUrl ?? pageUrl).toString());
};

const isSelectorVisible = (page: Page, selector: string): Promise<boolean> =>
  page
    .locator(selector)
    .first()
    .waitFor({ state: 'visible', timeout: LOGGED_IN_SELECTOR_TIMEOUT_MS })
    .then(
      () => true,
      () => false,
    );

const passesLoggedInCheck = async (page: Page, profile: IAuthProfile): Promise<boolean> => {
  const check = profile.loggedInCheck;

  if (typeof check === 'function') {
    return Boolean(await check(page).catch(() => false));
  }

  if ('selector' in check) {
    return isSelectorVisible(page, check.selector);
  }

  return !page.url().includes(check.urlExcludes);
};

export const isLoggedIn = async (page: Page, profile: IAuthProfile, baseUrl?: string): Promise<boolean> =>
  !isOnLoginUrl(page.url(), profile, baseUrl) && (await passesLoggedInCheck(page, profile));
