import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AUTH_GITIGNORE_COVERING_ENTRIES, AUTH_GITIGNORE_ENTRY } from '../constants/index';

export const ensureAuthGitignore = async (cwd: string): Promise<boolean> => {
  const path = join(cwd, '.gitignore');
  const current = await readFile(path, 'utf8').catch(() => '');
  const lines = current.split(/\r?\n/).map((line) => line.trim());

  if (lines.some((line) => AUTH_GITIGNORE_COVERING_ENTRIES.includes(line))) {
    return false;
  }

  const separator = current === '' || current.endsWith('\n') ? '' : '\n';

  await writeFile(path, `${current}${separator}${AUTH_GITIGNORE_ENTRY}\n`);

  return true;
};
