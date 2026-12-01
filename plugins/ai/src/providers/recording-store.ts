import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { IRecordingStore, TRecordingEntry, TRecordingFile } from '../types/index.js';
import { recordingFileSchema } from '../validators/index.js';

const readRecordingFile = async (path: string): Promise<TRecordingFile> => {
  if (!existsSync(path)) return recordingFileSchema.parse({});
  return recordingFileSchema.parse(JSON.parse(await readFile(path, 'utf8')));
};

export const createRecordingStore = (path: string): IRecordingStore => {
  let loaded: Promise<TRecordingFile> | null = null;
  const load = (): Promise<TRecordingFile> => (loaded ??= readRecordingFile(path));
  return {
    async entries() {
      return (await load()).entries;
    },
    async append(entry: TRecordingEntry) {
      const file = await load();
      file.entries.push(entry);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, `${JSON.stringify(file, null, 2)}\n`);
    },
  };
};

export const readRecordedModel = async (path: string): Promise<string | undefined> => (await readRecordingFile(path)).model;
