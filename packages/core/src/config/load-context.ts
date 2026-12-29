import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { MOVED_CONTEXT_KEYS } from '../constants/index';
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

const rejectMovedKeys = (raw: unknown, path: string): void => {
  const moved = MOVED_CONTEXT_KEYS.filter((key) => typeof raw === 'object' && raw !== null && key in raw);

  if (moved.length > 0) {
    throw new UiauditConfigError(
      `Invalid context file ${path}: ${moved.join(', ')} now belong in uiaudit.config. Put pages in the urls source, flows in the flows source, and baseUrl at the top level.`,
    );
  }
};

export const parseContext = (raw: unknown, path: string): TProductContext => {
  rejectMovedKeys(raw, path);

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
