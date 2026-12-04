import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { RESPONSE_CACHE_FOLDER } from '../constants/index.js';
import type { ICachedStructured, IResponseCache } from '../types/index.js';

const disabledCache: IResponseCache = {
  read: async () => null,
  write: async () => undefined,
};

export const createResponseCache = (cacheDir: string | null | undefined): IResponseCache => {
  if (!cacheDir) return disabledCache;
  const folder = join(cacheDir, RESPONSE_CACHE_FOLDER);
  const pathFor = (key: string): string => join(folder, `${key}.json`);
  return {
    async read(key) {
      if (!existsSync(pathFor(key))) return null;
      try {
        return JSON.parse(await readFile(pathFor(key), 'utf8')) as ICachedStructured;
      } catch {
        return null;
      }
    },
    async write(key, entry) {
      await mkdir(folder, { recursive: true });
      await writeFile(pathFor(key), JSON.stringify(entry));
    },
  };
};
