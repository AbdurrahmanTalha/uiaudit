import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

let cachedSource: Promise<string> | null = null;

const locateAxeCore = (): string => {
  const fromCapture = createRequire(import.meta.url);
  const axePlaywrightEntry = fromCapture.resolve('@axe-core/playwright');

  return createRequire(axePlaywrightEntry).resolve('axe-core/axe.min.js');
};

export const loadAxeSource = (): Promise<string> => {
  cachedSource ??= readFile(locateAxeCore(), 'utf8');

  return cachedSource;
};
