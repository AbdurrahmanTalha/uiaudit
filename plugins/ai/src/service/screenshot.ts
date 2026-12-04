import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, resolve } from 'node:path';
import { stableHash } from '@uiaudit/core';
import type { IPageSnapshot } from '@uiaudit/core';
import { DATA_URI_PATTERN, SCREENSHOT_MEDIA_TYPES } from '../constants/index.js';
import type { IScreenshot } from '../types/index.js';

const fromDataUri = (uri: string): IScreenshot | null => {
  const match = DATA_URI_PATTERN.exec(uri);
  if (!match?.[1] || !match[2]) return null;
  return { image: { kind: 'image', mediaType: match[1], base64: match[2] }, hash: stableHash(match[2]) };
};

const fromFile = (path: string, cwd: string): IScreenshot | null => {
  const absolute = isAbsolute(path) ? path : resolve(cwd, path);
  const mediaType = SCREENSHOT_MEDIA_TYPES[extname(absolute).toLowerCase()];
  if (!mediaType || !existsSync(absolute)) return null;
  const base64 = readFileSync(absolute).toString('base64');
  return { image: { kind: 'image', mediaType, base64 }, hash: stableHash(base64) };
};

export const loadScreenshot = (snapshot: IPageSnapshot, cwd: string): IScreenshot | null => {
  if (!snapshot.screenshot) return null;
  return fromDataUri(snapshot.screenshot) ?? fromFile(snapshot.screenshot, cwd);
};
