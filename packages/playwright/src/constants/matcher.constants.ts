import type { IViewport } from '@uiaudit/core';
import type { IViewportBreakpoint } from '../types/index.js';

export const MATCHER_NAME = 'toBeConsistent';
export const FALLBACK_VIEWPORT: IViewport = { name: 'desktop', width: 1280, height: 720 };
export const VIEWPORT_BREAKPOINTS: readonly IViewportBreakpoint[] = [
  { name: 'mobile', maxWidth: 767 },
  { name: 'tablet', maxWidth: 1023 },
];
export const DESKTOP_VIEWPORT_NAME = 'desktop';
export const MAX_LISTED_ISSUES = 20;
