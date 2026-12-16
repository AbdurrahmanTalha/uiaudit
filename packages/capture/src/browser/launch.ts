import type { IViewport } from '@uiaudit/core';
import { type Browser, type BrowserContextOptions, chromium } from 'playwright';
import { MISSING_BROWSER_PATTERN } from '../constants/index';
import { errorMessage } from '../utils/index';
import { BrowserNotInstalledError } from './browser-not-installed-error';

export const launchBrowser = async (headless = true): Promise<Browser> => {
  try {
    return await chromium.launch({ headless });
  } catch (error) {
    if (MISSING_BROWSER_PATTERN.test(errorMessage(error))) {
      throw new BrowserNotInstalledError({ cause: error });
    }

    throw error;
  }
};

export const contextOptionsFor = (viewport: IViewport, baseUrl?: string): BrowserContextOptions => ({
  viewport: { width: viewport.width, height: viewport.height },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
  baseURL: baseUrl,
  ignoreHTTPSErrors: true,
});
