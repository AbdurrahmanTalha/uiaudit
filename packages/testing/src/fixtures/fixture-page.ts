import type { Browser, BrowserContext, Page } from 'playwright';
import type { IViewport } from '@uiaudit/core';
import { FIXTURE_NAVIGATION_TIMEOUT_MS } from '../constants/index.js';

export const openViewportContext = (browser: Browser, viewport: IViewport): Promise<BrowserContext> =>
  browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });

export const openFixturePage = async (context: BrowserContext, url: string): Promise<Page> => {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'load', timeout: FIXTURE_NAVIGATION_TIMEOUT_MS });
  return page;
};
