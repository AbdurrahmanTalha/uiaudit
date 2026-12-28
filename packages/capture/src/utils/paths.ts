import { isAbsolute, relative, sep } from 'node:path';

export const isInside = (root: string, path: string): boolean => {
  const fromRoot = relative(root, path);

  return fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`) && !isAbsolute(fromRoot);
};

export const hasDotSegment = (path: string): boolean => path.split(/[\\/]/).some((segment) => segment.startsWith('.'));
