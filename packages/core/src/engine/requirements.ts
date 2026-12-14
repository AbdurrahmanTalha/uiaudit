import { REQUIREMENT_LABELS } from '../constants/index';
import type { IRequirementEnv, IResolvedRule, IRunnableRules, TRuleRequirement } from '../types/index';

const unmetRequirement = (resolved: IResolvedRule, env: IRequirementEnv): TRuleRequirement | undefined =>
  (resolved.rule.meta.requires ?? []).find((requirement) => !env[requirement]);

const missingAnalyzer = (resolved: IResolvedRule, env: IRequirementEnv): string | undefined =>
  (resolved.rule.meta.uses ?? []).find((id) => !env.analyzers.has(id));

const requirementNotice = (requirement: TRuleRequirement, ruleIds: string[]): string =>
  `Skipped ${ruleIds.length} rule(s) that need ${REQUIREMENT_LABELS[requirement]}: ${ruleIds.join(', ')}.`;

const groupBy = <K, V>(entries: [K, V][]): Map<K, V[]> => {
  const groups = new Map<K, V[]>();

  for (const [key, value] of entries) {
    groups.set(key, [...(groups.get(key) ?? []), value]);
  }

  return groups;
};

export const filterRunnableRules = (rules: IResolvedRule[], env: IRequirementEnv): IRunnableRules => {
  const unmet: [TRuleRequirement, string][] = [];
  const notices: string[] = [];

  const runnable = rules.filter((resolved) => {
    const id = resolved.rule.meta.id;
    const requirement = unmetRequirement(resolved, env);

    if (requirement) {
      unmet.push([requirement, id]);

      return false;
    }

    const analyzer = missingAnalyzer(resolved, env);

    if (analyzer) {
      notices.push(`Skipped '${id}': it uses analyzer '${analyzer}', which no loaded plugin provides.`);
    }

    return analyzer === undefined;
  });

  const requirementNotices = [...groupBy(unmet)].map(([requirement, ids]) => requirementNotice(requirement, ids));

  return { rules: runnable, notices: [...requirementNotices, ...notices] };
};
