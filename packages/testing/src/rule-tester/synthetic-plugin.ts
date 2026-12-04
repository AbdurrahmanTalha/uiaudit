import { API_VERSION, rulePrefix } from '@uiaudit/core';
import type { IAnalyzerDefinition, IExtractorDefinition, ILlmService, IPluginDefinition, IRuleDefinition } from '@uiaudit/core';
import { SYNTHETIC_PLUGIN_NAME } from '../constants/index.js';

const uniqueById = <T extends { id: string }>(items: T[]): T[] => [...new Map(items.map((item) => [item.id, item])).values()];

const analyzersOf = (plugins: IPluginDefinition[]): IAnalyzerDefinition<unknown>[] =>
  uniqueById(plugins.flatMap((plugin) => plugin.analyzers ?? []));

export const extractorsOf = (plugins: IPluginDefinition[]): IExtractorDefinition<unknown>[] =>
  uniqueById(plugins.flatMap((plugin) => plugin.extractors ?? []));

export const pluginLlmOf = (plugins: IPluginDefinition[]): ILlmService | undefined => plugins.find((plugin) => plugin.llm)?.llm;

export const buildSyntheticPlugin = <O>(rule: IRuleDefinition<O>, plugins: IPluginDefinition[], llm?: ILlmService): IPluginDefinition => ({
  name: SYNTHETIC_PLUGIN_NAME,
  apiVersion: API_VERSION,
  prefixes: [rulePrefix(rule.meta.id)],
  rules: [rule],
  analyzers: analyzersOf(plugins),
  extractors: extractorsOf(plugins),
  ...(llm ? { llm } : {}),
});
