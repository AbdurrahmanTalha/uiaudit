import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { IPageSnapshot } from '@uiaudit/core';
import { ANONYMOUS_PROFILE, CACHE_FILE_EXTENSION } from '../constants/index';
import type { ISnapshotCache } from '../types/index';
import { fileSafeName } from '../utils/index';

const profileDirectory = (cacheDir: string, profile: string | null): string =>
  join(cacheDir, fileSafeName(profile ?? ANONYMOUS_PROFILE));

const cacheFile = (cacheDir: string, profile: string | null, key: string): string =>
  join(profileDirectory(cacheDir, profile), `${key}${CACHE_FILE_EXTENSION}`);

const screenshotStillExists = (snapshot: IPageSnapshot): boolean =>
  snapshot.screenshot === '' || existsSync(snapshot.screenshot);

export const createSnapshotCache = (cacheDir: string): ISnapshotCache => ({
  async read(profile, key) {
    const json = await readFile(cacheFile(cacheDir, profile, key), 'utf8').catch(() => null);

    if (!json) {
      return null;
    }

    try {
      const snapshot = JSON.parse(json) as IPageSnapshot;

      return screenshotStillExists(snapshot) ? snapshot : null;
    } catch {
      return null;
    }
  },
  async write(profile, key, snapshot) {
    await mkdir(profileDirectory(cacheDir, profile), { recursive: true });
    await writeFile(cacheFile(cacheDir, profile, key), JSON.stringify(snapshot));
  },
});
