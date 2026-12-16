import type { IPluginDefinition } from '@uiaudit/core';
import type { IRuleDescription } from 'uiaudit';
import { allRules, defaultPlugins, describeRule } from 'uiaudit';
export const documentedPlugins = (): IPluginDefinition[] => defaultPlugins();

export const collectRuleDescriptions = (plugins: readonly IPluginDefinition[]): IRuleDescription[] =>
  allRules(plugins)
    .map(describeRule)
    .sort((first, second) => first.id.localeCompare(second.id));
