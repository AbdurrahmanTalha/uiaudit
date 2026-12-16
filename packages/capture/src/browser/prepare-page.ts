import type { IViewport } from '@uiaudit/core';
import type { Page } from 'playwright';
import { DISABLE_ANIMATIONS_CSS, EVALUATE_NAME_SHIM, FONTS_READY_TIMEOUT_MS } from '../constants/index';
import { installStyleReader, waitForFonts } from '../extract/index';

export const installInPageHelpers = async (page: Page): Promise<void> => {
  await page.evaluate(EVALUATE_NAME_SHIM);
  await page.evaluate(installStyleReader);
};

export const ensureViewport = async (page: Page, viewport: IViewport): Promise<void> => {
  const current = page.viewportSize();

  if (current?.width === viewport.width && current?.height === viewport.height) {
    return;
  }

  await page.setViewportSize({ width: viewport.width, height: viewport.height });
};

export const waitForPageFonts = async (page: Page): Promise<void> => {
  await page.evaluate(waitForFonts, FONTS_READY_TIMEOUT_MS).catch(() => false);
};

export const disableAnimations = async (page: Page): Promise<void> => {
  await page.addStyleTag({ content: DISABLE_ANIMATIONS_CSS }).catch(() => undefined);
};
