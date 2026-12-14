import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { URL_SCHEME_PATTERN } from '../constants/index';
import type { ITarget } from '../types/index';
import { fileTarget, findFiles } from './files-source';
import { idFromUrl, resolveUrl } from './url-resolution';

const targetsForPath = async (arg: string, cwd: string): Promise<ITarget[]> => {
  const absolute = resolve(cwd, arg);

  if (existsSync(absolute) && statSync(absolute).isDirectory()) {
    return (await findFiles(['**/*.html'], absolute, ['**/node_modules/**'])).map((file) => fileTarget(file, cwd));
  }

  if (existsSync(absolute)) {
    return [fileTarget(absolute, cwd)];
  }

  return (await findFiles([arg], cwd)).map((file) => fileTarget(file, cwd));
};

export const resolveTargetArgs = async (args: readonly string[], cwd: string, baseUrl?: string): Promise<ITarget[]> => {
  const targets: ITarget[] = [];

  for (const arg of args) {
    if (URL_SCHEME_PATTERN.test(arg)) {
      targets.push({ id: idFromUrl(arg), url: arg });
    } else if (arg.startsWith('/') && baseUrl && !existsSync(arg)) {
      targets.push({ id: idFromUrl(resolveUrl(arg, baseUrl)), url: resolveUrl(arg, baseUrl) });
    } else {
      targets.push(...(await targetsForPath(arg, cwd)));
    }
  }

  return targets;
};
