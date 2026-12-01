import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadConfig, presetKey } from '@uiaudit/core';
import type { IPluginDefinition, IUiauditConfig } from '@uiaudit/core';
import { AI_EXPLAIN_SETTINGS_KEY, DEFAULT_BASELINE_FILE, DEFAULT_CONTEXT_FILE, RECOMMENDED_PRESET } from '../constants/index.js';
import type { IRunConfig, IRunConfigOverrides } from '../types/index.js';
import { defaultPlugins, withBuiltinPlugins } from './default-plugins.js';

const recommendedPresets = (plugins: readonly IPluginDefinition[]): string[] =>
  plugins.filter((plugin) => plugin.presets?.[RECOMMENDED_PRESET]).map((plugin) => presetKey(plugin.name, RECOMMENDED_PRESET));

const discoverContext = (cwd: string): string | undefined =>
  existsSync(resolve(cwd, DEFAULT_CONTEXT_FILE)) ? DEFAULT_CONTEXT_FILE : undefined;

const discoverBaseline = (cwd: string): string | undefined =>
  existsSync(resolve(cwd, DEFAULT_BASELINE_FILE)) ? DEFAULT_BASELINE_FILE : undefined;

const withAiExplain = (config: IUiauditConfig): IUiauditConfig => {
  const settings = config.settings ?? {};
  return { ...config, settings: { ...settings, [AI_EXPLAIN_SETTINGS_KEY]: { ...settings[AI_EXPLAIN_SETTINGS_KEY], explain: true } } };
};

const applyOverrides = (config: IUiauditConfig, cwd: string, overrides: IRunConfigOverrides): IUiauditConfig => {
  const { cacheDir, ...rest } = config;
  const context = overrides.contextPath ?? config.context ?? discoverContext(cwd);
  const baseline = config.baseline ?? discoverBaseline(cwd);
  const adjusted: IUiauditConfig = {
    ...rest,
    ...(overrides.noCache || cacheDir === undefined ? {} : { cacheDir }),
    ...(context ? { context } : {}),
    ...(baseline ? { baseline } : {}),
    ...(overrides.viewports?.length ? { viewports: overrides.viewports as IUiauditConfig['viewports'] } : {}),
    ...(overrides.maxWarnings !== undefined ? { maxWarnings: overrides.maxWarnings } : {}),
  };
  return overrides.aiExplain ? withAiExplain(adjusted) : adjusted;
};

const withZeroConfigPresets = (config: IUiauditConfig, plugins: IPluginDefinition[]): IUiauditConfig =>
  ({ ...config, plugins, extends: recommendedPresets(plugins) });

export const resolveRunConfig = async (
  cwd: string,
  configPath?: string,
  overrides: IRunConfigOverrides = {},
): Promise<IRunConfig> => {
  const loaded = await loadConfig(cwd, configPath);
  const zeroConfig = loaded.path === null;
  const plugins = withBuiltinPlugins(loaded.config.plugins ?? defaultPlugins());
  const base: IUiauditConfig = zeroConfig ? withZeroConfigPresets(loaded.config, plugins) : { ...loaded.config, plugins };
  return { config: applyOverrides(base, cwd, overrides), path: loaded.path, zeroConfig, plugins };
};
