import type { IViewport } from '@uiaudit/core';
import type { Page } from 'playwright';
import { DESKTOP_VIEWPORT_NAME, FALLBACK_VIEWPORT, VIEWPORT_BREAKPOINTS } from '../constants/index';

export const viewportNameFor = (width: number): string =>
  VIEWPORT_BREAKPOINTS.find((breakpoint) => width <= breakpoint.maxWidth)?.name ?? DESKTOP_VIEWPORT_NAME;

export const currentViewport = (page: Page, name?: string): IViewport => {
  const size = page.viewportSize();

  if (!size) {
    return name ? { ...FALLBACK_VIEWPORT, name } : FALLBACK_VIEWPORT;
  }

  return { name: name ?? viewportNameFor(size.width), width: size.width, height: size.height };
};
