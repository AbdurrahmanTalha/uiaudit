import { allRules, defaultPlugins, describeRule } from '@uiaudit/cli';
import type { IRuleDescription } from '@uiaudit/cli';
import { API_VERSION, definePlugin } from '@uiaudit/core';
import type { IPluginDefinition } from '@uiaudit/core';
import { AI_PLUGIN_NAME, AI_RULES } from '@uiaudit/plugin-ai';

const aiRulesPlugin = (): IPluginDefinition => definePlugin({ name: AI_PLUGIN_NAME, apiVersion: API_VERSION, prefixes: [AI_PLUGIN_NAME], rules: AI_RULES });

export const documentedPlugins = (): IPluginDefinition[] => [...defaultPlugins(), aiRulesPlugin()];

export const collectRuleDescriptions = (plugins: readonly IPluginDefinition[]): IRuleDescription[] =>
  allRules(plugins)
    .map(describeRule)
    .sort((first, second) => first.id.localeCompare(second.id));
