import { join } from 'node:path';
import type { ICaptureOptions } from '@uiaudit/core';

export const DESKTOP = { name: 'desktop', width: 1200, height: 800 };

export const optionsFor = (cwd: string, overrides: Partial<ICaptureOptions> = {}): ICaptureOptions => ({
  cwd,
  viewports: [DESKTOP],
  extractors: [],
  context: null,
  outDir: join(cwd, 'out'),
  states: false,
  a11y: false,
  ...overrides,
});
