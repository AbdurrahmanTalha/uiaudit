import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { createJiti } from 'jiti';
import { CONFIG_FILE_NAMES, JSON_CONFIG_EXTENSION } from '../constants/index';
import type { ILoadedConfig, IUiauditConfig } from '../types/index';
import { describeZodError, errorMessage, UiauditConfigError } from '../utils/index';
import { uiauditConfigSchema } from '../validators/index';

const configFileIn = (dir: string): string | null =>
  CONFIG_FILE_NAMES.map((name) => resolve(dir, name)).find((path) => existsSync(path)) ?? null;

const findConfigFile = (cwd: string): string | null => {
  let dir = resolve(cwd);

  while (true) {
    const found = configFileIn(dir);

    if (found) {
      return found;
    }

    const parent = dirname(dir);

    if (parent === dir) {
      return null;
    }

    dir = parent;
  }
};

const readJsonConfig = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, 'utf8'));

const importModuleConfig = async (path: string): Promise<unknown> => {
  const jiti = createJiti(import.meta.url, { interopDefault: true, moduleCache: false });

  return jiti.import(path, { default: true });
};

const readConfigFile = async (path: string): Promise<unknown> => {
  try {
    return extname(path) === JSON_CONFIG_EXTENSION ? await readJsonConfig(path) : await importModuleConfig(path);
  } catch (error) {
    throw new UiauditConfigError(`Could not load config ${path}: ${errorMessage(error)}`);
  }
};

export const validateConfig = (raw: unknown, path: string): IUiauditConfig => {
  const parsed = uiauditConfigSchema.safeParse(raw ?? {});

  if (!parsed.success) {
    throw new UiauditConfigError(`Invalid config ${path}: ${describeZodError(parsed.error)}`);
  }

  return raw as IUiauditConfig;
};

const locateConfig = (cwd: string, explicitPath?: string): string | null => {
  if (!explicitPath) {
    return findConfigFile(cwd);
  }

  const path = resolve(cwd, explicitPath);

  if (!existsSync(path)) {
    throw new UiauditConfigError(`Config file not found: ${path}`);
  }

  return path;
};

export const loadConfig = async (cwd: string, explicitPath?: string): Promise<ILoadedConfig> => {
  const path = locateConfig(cwd, explicitPath);

  if (!path) {
    return { config: {}, path: null };
  }

  return { config: validateConfig(await readConfigFile(path), path), path };
};
