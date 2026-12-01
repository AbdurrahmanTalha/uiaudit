import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative } from 'node:path';

export const writeTextFile = async (path: string, content: string): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
};

export const writeJsonFile = async (path: string, value: unknown): Promise<void> =>
  writeTextFile(path, `${JSON.stringify(value, null, 2)}\n`);

export const readJsonFile = async (path: string): Promise<unknown | null> =>
  existsSync(path) ? (JSON.parse(await readFile(path, 'utf8')) as unknown) : null;

export const readTextIfExists = async (path: string): Promise<string | null> =>
  existsSync(path) ? readFile(path, 'utf8') : null;

export const projectRelative = (cwd: string, path: string): string =>
  (isAbsolute(path) ? relative(cwd, path) : path).split('\\').join('/');
