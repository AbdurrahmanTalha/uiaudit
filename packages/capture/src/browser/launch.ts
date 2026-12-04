import { chromium, type Browser, type BrowserContext, type BrowserContextOptions } from 'playwright';
import type { IViewport } from '@uiaudit/core';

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
