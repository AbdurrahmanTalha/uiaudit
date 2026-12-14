import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import type { TProductContext } from '../types/index';
import { describeZodError, errorMessage, UiauditConfigError } from '../utils/index';
import { productContextSchema } from '../validators/index';

const readYaml = async (path: string): Promise<unknown> => {
  try {
    return parse(await readFile(path, 'utf8')) ?? {};
  } catch (error) {
    throw new UiauditConfigError(`Could not read context file ${path}: ${errorMessage(error)}`);
  }
};

export const parseContext = (raw: unknown, path: string): TProductContext => {
  const parsed = productContextSchema.safeParse(raw ?? {});

  if (!parsed.success) {
    throw new UiauditConfigError(`Invalid context file ${path}: ${describeZodError(parsed.error)}`);
  }

  return parsed.data;
};

export const loadContext = async (path: string, cwd: string): Promise<TProductContext> => {
  const absolutePath = resolve(cwd, path);

  return parseContext(await readYaml(absolutePath), absolutePath);
};
