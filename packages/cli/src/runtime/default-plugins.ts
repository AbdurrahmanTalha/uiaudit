import { capturePlugin } from '@uiaudit/capture';
import type { IPluginDefinition } from '@uiaudit/core';
import { coreSourcesPlugin } from '@uiaudit/core';
import { formattersPlugin } from '@uiaudit/formatters';
import a11y from '@uiaudit/plugin-a11y';
import content from '@uiaudit/plugin-content';
import interaction from '@uiaudit/plugin-interaction';
import visual from '@uiaudit/plugin-visual';

export const builtinPlugins = (): IPluginDefinition[] => [formattersPlugin, coreSourcesPlugin, capturePlugin];

export const defaultPlugins = (): IPluginDefinition[] => [visual, interaction, a11y, content, ...builtinPlugins()];

export const withBuiltinPlugins = (plugins: readonly IPluginDefinition[]): IPluginDefinition[] => {
  const names = new Set(plugins.map((plugin) => plugin.name));

  return [...plugins, ...builtinPlugins().filter((plugin) => !names.has(plugin.name))];
};
