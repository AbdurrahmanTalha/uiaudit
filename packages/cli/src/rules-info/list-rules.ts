import { resolveRules } from '@uiaudit/core';
import type { IPluginDefinition, IResolvedRuleSet, IUiauditConfig, TRuleLevel } from '@uiaudit/core';
import { resolveRunConfig } from '../runtime/index.js';
import type { IRuleDescription, IRuleListing, IRulesQuery } from '../types/index.js';
import { allRules, describeRule, findRule } from './describe-rule.js';

const effectiveLevels = (ruleSet: IResolvedRuleSet): Map<string, TRuleLevel> =>
  new Map(ruleSet.rules.map((resolved) => [resolved.rule.meta.id, resolved.variants[0]?.level ?? 'off']));

export const ruleListings = (config: IUiauditConfig, plugins: readonly IPluginDefinition[], ai?: boolean): IRuleListing[] => {
  const levels = effectiveLevels(resolveRules(config, plugins, ai === undefined ? {} : { ai }));
  return allRules(plugins)
    .map(({ rule, plugin }) => ({
      id: rule.meta.id,
      plugin: plugin.name,
      category: String(rule.meta.category),
      description: rule.meta.description,
      scope: rule.meta.scope,
      defaultSeverity: rule.meta.defaultSeverity,
      status: levels.get(rule.meta.id) ?? 'off',
      ai: rule.meta.ai ?? false,
      fixable: rule.meta.fixable ?? null,
      requires: rule.meta.requires ?? [],
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
};

export const listRules = async (query: IRulesQuery): Promise<IRuleListing[]> => {
  const runConfig = await resolveRunConfig(query.cwd, query.configPath);
  const ai = runConfig.zeroConfig ? false : query.ai;
  return ruleListings(runConfig.config, runConfig.plugins, ai);
};

export const explainRule = async (ruleId: string, query: Omit<IRulesQuery, 'ai'>): Promise<IRuleDescription> => {
  const runConfig = await resolveRunConfig(query.cwd, query.configPath);
  return describeRule(findRule(ruleId, runConfig.plugins));
};
