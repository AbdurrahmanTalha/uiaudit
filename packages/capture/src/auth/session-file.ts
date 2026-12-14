import { chmod, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { AUTH_DIR, SESSION_FILE_MODE } from '../constants/index';
import type { ISessionData, ISessionFile } from '../types/index';
import { fileSafeName } from '../utils/index';
import { sessionFileSchema } from '../validators/index';

export const sessionFilePath = (cwd: string, profile: string): string =>
  join(cwd, AUTH_DIR, `${fileSafeName(profile)}.json`);

export const toSessionData = (file: ISessionFile): ISessionData => {
  const { sessionStorage, ...storageState } = file;

  return sessionStorage ? { storageState, sessionStorage } : { storageState };
};

export const toSessionFile = (data: ISessionData): ISessionFile =>
  data.sessionStorage ? { ...data.storageState, sessionStorage: data.sessionStorage } : { ...data.storageState };

export const parseSessionJson = (json: string): ISessionData =>
  toSessionData(sessionFileSchema.parse(JSON.parse(json)) as unknown as ISessionFile);

export const readSessionFile = async (path: string): Promise<{ data: ISessionData; ageMs: number } | null> => {
  const info = await stat(path).catch(() => null);

  if (!info) {
    return null;
  }

  const data = parseSessionJson(await readFile(path, 'utf8'));

  return { data, ageMs: Date.now() - info.mtimeMs };
};

export const writeSessionFile = async (path: string, data: ISessionData): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(toSessionFile(data), null, 2), { mode: SESSION_FILE_MODE });
  await chmod(path, SESSION_FILE_MODE);
};

export const deleteSessionFile = async (path: string): Promise<boolean> => {
  const existed = (await stat(path).catch(() => null)) !== null;

  await rm(path, { force: true });

  return existed;
};

export const encodeSession = (data: ISessionData): string =>
  Buffer.from(JSON.stringify(toSessionFile(data)), 'utf8').toString('base64');

export const decodeSession = (base64: string): ISessionData =>
  parseSessionJson(Buffer.from(base64.trim(), 'base64').toString('utf8'));
