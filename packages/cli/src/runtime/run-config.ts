import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { IPluginDefinition, IUiauditConfig } from '@uiaudit/core';
import { loadConfig, presetKey } from '@uiaudit/core';
import { DEFAULT_BASELINE_FILE, DEFAULT_CONTEXT_FILE, RECOMMENDED_PRESET } from '../constants/index';
import type { IRunConfig, IRunConfigOverrides } from '../types/index';
import { defaultPlugins, withBuiltinPlugins } from './default-plugins';

const recommendedPresets = (plugins: readonly IPluginDefinition[]): string[] =>
  plugins
    .filter((plugin) => plugin.presets?.[RECOMMENDED_PRESET])
    .map((plugin) => presetKey(plugin.name, RECOMMENDED_PRESET));

const discoverContext = (cwd: string): string | undefined =>
  existsSync(resolve(cwd, DEFAULT_CONTEXT_FILE)) ? DEFAULT_CONTEXT_FILE : undefined;

const discoverBaseline = (cwd: string): string | undefined =>
  existsSync(resolve(cwd, DEFAULT_BASELINE_FILE)) ? DEFAULT_BASELINE_FILE : undefined;

const applyOverrides = (config: IUiauditConfig, cwd: string, overrides: IRunConfigOverrides): IUiauditConfig => {
  const { cacheDir, ...rest } = config;
  const context = overrides.contextPath ?? config.context ?? discoverContext(cwd);
  const baseline = config.baseline ?? discoverBaseline(cwd);

  return {
    ...rest,
    ...(overrides.noCache || cacheDir === undefined ? {} : { cacheDir }),
    ...(context ? { context } : {}),
    ...(baseline ? { baseline } : {}),
    ...(overrides.viewports?.length ? { viewports: overrides.viewports as IUiauditConfig['viewports'] } : {}),
    ...(overrides.maxWarnings !== undefined ? { maxWarnings: overrides.maxWarnings } : {}),
  };
};

const withZeroConfigPresets = (config: IUiauditConfig, plugins: IPluginDefinition[]): IUiauditConfig => ({
  ...config,
  plugins,
  extends: recommendedPresets(plugins),
});

export const resolveRunConfig = async (
  cwd: string,
  configPath?: string,
  overrides: IRunConfigOverrides = {},
): Promise<IRunConfig> => {
  const loaded = await loadConfig(cwd, configPath);
  const zeroConfig = loaded.path === null;
  const plugins = withBuiltinPlugins(loaded.config.plugins ?? defaultPlugins());

  const base: IUiauditConfig = zeroConfig
    ? withZeroConfigPresets(loaded.config, plugins)
    : { ...loaded.config, plugins };

  return { config: applyOverrides(base, cwd, overrides), path: loaded.path, zeroConfig, plugins };
};
