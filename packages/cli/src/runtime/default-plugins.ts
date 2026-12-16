import { capturePlugin } from '@uiaudit/capture';
import type { IPluginDefinition } from '@uiaudit/core';
import { coreSourcesPlugin } from '@uiaudit/core';
import { formattersPlugin } from '@uiaudit/formatters';
import interaction from '@uiaudit/plugin-interaction';
import visual from '@uiaudit/plugin-visual';

export const builtinPlugins = (): IPluginDefinition[] => [formattersPlugin, coreSourcesPlugin, capturePlugin];

export const defaultPlugins = (): IPluginDefinition[] => [visual, interaction, ...builtinPlugins()];

export const withBuiltinPlugins = (plugins: readonly IPluginDefinition[]): IPluginDefinition[] => {
  const names = new Set(plugins.map((plugin) => plugin.name));

  return [...plugins, ...builtinPlugins().filter((plugin) => !names.has(plugin.name))];
};
