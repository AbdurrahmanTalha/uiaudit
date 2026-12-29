import { resolve } from 'node:path';
import { type IPageSnapshot, pageChangeHash } from '@uiaudit/core';
import { OUTDATED_PAGE_HASHES_MESSAGE, PAGE_HASHES_FILE, PAGE_HASHES_SCHEMA_VERSION } from '../constants/index';
import type { TPageHashesFile } from '../types/index';
import { CliUsageError, readJsonFile, writeJsonFile } from '../utils/index';
import { outdatedPageHashesFileSchema, pageHashesFileSchema } from '../validators/index';

export const pageHashesPath = (cwd: string): string => resolve(cwd, PAGE_HASHES_FILE);

export const pageKey = (snapshot: IPageSnapshot): string => `${snapshot.pageId}@${snapshot.viewport.name}`;

export const pageHashesFrom = (snapshots: readonly IPageSnapshot[]): TPageHashesFile => ({
  schemaVersion: PAGE_HASHES_SCHEMA_VERSION,
  pages: Object.fromEntries(snapshots.map((snapshot) => [pageKey(snapshot), pageChangeHash(snapshot)])),
});

export const savePageHashes = async (cwd: string, snapshots: readonly IPageSnapshot[]): Promise<string> => {
  const path = pageHashesPath(cwd);

  await writeJsonFile(path, pageHashesFrom(snapshots));

  return path;
};

export const loadPageHashes = async (cwd: string): Promise<TPageHashesFile> => {
  const raw = await readJsonFile(pageHashesPath(cwd));

  if (raw === null) {
    throw new CliUsageError('No baseline page hashes found. Run `uiaudit baseline save` first.');
  }

  if (outdatedPageHashesFileSchema.safeParse(raw).success) {
    throw new CliUsageError(OUTDATED_PAGE_HASHES_MESSAGE);
  }

  const parsed = pageHashesFileSchema.safeParse(raw);

  if (!parsed.success) {
    throw new CliUsageError('The baseline page hash file is invalid. Run `uiaudit baseline save` again.');
  }

  return parsed.data;
};

export const changedPagesSelector =
  (hashes: TPageHashesFile) =>
  (snapshots: IPageSnapshot[]): IPageSnapshot[] =>
    snapshots.filter((snapshot) => hashes.pages[pageKey(snapshot)] !== pageChangeHash(snapshot));
