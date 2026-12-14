import type { IViewport } from '@uiaudit/core';
import { type Browser, type BrowserContext, type BrowserContextOptions, chromium } from 'playwright';

export const launchBrowser = (headless = true): Promise<Browser> => chromium.launch({ headless });

export const contextOptionsFor = (viewport: IViewport, baseUrl?: string): BrowserContextOptions => ({
  viewport: { width: viewport.width, height: viewport.height },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
  baseURL: baseUrl,
  ignoreHTTPSErrors: true,
});

export const closeQuietly = async (context: BrowserContext): Promise<void> => {
  await context.close().catch(() => undefined);
};
