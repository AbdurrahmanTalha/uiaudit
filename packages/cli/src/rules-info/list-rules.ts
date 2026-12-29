import type { IPluginDefinition, IResolvedRuleSet, IUiauditConfig, TRuleLevel } from '@uiaudit/core';
import { resolveRules } from '@uiaudit/core';
import { resolveRunConfig } from '../runtime/index';
import type { IRuleDescription, IRuleListing, IRulesQuery } from '../types/index';
import { allRules, describeRule, findRule } from './describe-rule';

const effectiveLevels = (ruleSet: IResolvedRuleSet): Map<string, TRuleLevel> =>
  new Map(ruleSet.rules.map((resolved) => [resolved.rule.meta.id, resolved.variants[0]?.level ?? 'off']));

export const ruleListings = (config: IUiauditConfig, plugins: readonly IPluginDefinition[]): IRuleListing[] => {
  const levels = effectiveLevels(resolveRules(config, plugins));

  return allRules(plugins)
    .map(({ rule, plugin }) => ({
      id: rule.meta.id,
      plugin: plugin.name,
      category: String(rule.meta.category),
      description: rule.meta.description,
      scope: rule.meta.scope,
      defaultSeverity: rule.meta.defaultSeverity,
      status: levels.get(rule.meta.id) ?? 'off',
      fixable: rule.meta.fixable ? ('suggestion' as const) : null,
      requires: rule.meta.requires ?? [],
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
};

export const listRules = async (query: IRulesQuery): Promise<IRuleListing[]> => {
  const runConfig = await resolveRunConfig(query.cwd, query.configPath);

  return ruleListings(runConfig.config, runConfig.plugins);
};

export const explainRule = async (ruleId: string, query: IRulesQuery): Promise<IRuleDescription> => {
  const runConfig = await resolveRunConfig(query.cwd, query.configPath);

  return describeRule(findRule(ruleId, runConfig.plugins));
};
