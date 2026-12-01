import { relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import fg from 'fast-glob';
import { HTML_EXTENSION_PATTERN } from '../constants/index.js';
import { defineSource } from '../define/index.js';
import type { ITarget, TFilesSourceOptions } from '../types/index.js';
import { filesSourceOptionsSchema } from '../validators/index.js';

export const fileTarget = (absolutePath: string, cwd: string): ITarget => ({
  id: relative(cwd, absolutePath).split('\\').join('/').replace(HTML_EXTENSION_PATTERN, ''),
  url: pathToFileURL(absolutePath).href,
  file: absolutePath,
});

export const findFiles = async (patterns: string[], cwd: string, ignore: string[] = []): Promise<string[]> => {
  const matches = await fg(patterns, { cwd, ignore, absolute: true, onlyFiles: true, dot: false });
  return matches.map((path) => resolve(path)).sort();
};

export const filesSource = defineSource<TFilesSourceOptions>({
  id: 'files',
  options: filesSourceOptionsSchema,
  async targets(options, ctx) {
    const files = await findFiles(options.include, ctx.cwd, options.exclude);
    return files.map((file) => fileTarget(file, ctx.cwd));
  },
});
