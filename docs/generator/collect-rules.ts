import type { IRuleDescription } from '@uiaudit/cli';
import { allRules, defaultPlugins, describeRule } from '@uiaudit/cli';
import type { IPluginDefinition } from '@uiaudit/core';
export const documentedPlugins = (): IPluginDefinition[] => defaultPlugins();

export const collectRuleDescriptions = (plugins: readonly IPluginDefinition[]): IRuleDescription[] =>
  allRules(plugins)
    .map(describeRule)
    .sort((first, second) => first.id.localeCompare(second.id));
