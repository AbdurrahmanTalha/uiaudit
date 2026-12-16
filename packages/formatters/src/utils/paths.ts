import { isAbsolute, relative, resolve } from 'node:path';

export const toPosixPath = (path: string): string => path.split('\\').join('/');

export const relativeToCwd = (path: string, cwd: string): string => {
  const absolute = isAbsolute(path) ? path : resolve(cwd, path);
  const fromCwd = relative(cwd, absolute);
  const isOutsideCwd = fromCwd.startsWith('..') || isAbsolute(fromCwd);

  return toPosixPath(isOutsideCwd ? absolute : fromCwd);
};
