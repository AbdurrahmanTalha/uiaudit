import type { ICoreRuleIssuer, IIssue, IIssueBuildEnv, IIssueInput, IResolvedRule, TSeverity } from '../types/index';
import { governingVariantIndex } from './instances';
import { buildIssue, primarySnapshot } from './issue-builder';

const levelFor = (resolved: IResolvedRule, pageId: string | null, url: string | null): TSeverity | null => {
  const index = pageId === null ? 0 : governingVariantIndex(resolved, pageId, url ?? '');
  const level = resolved.variants[index]?.level ?? 'off';
  return level === 'off' ? null : level;
};

const pagesOf = (input: IIssueInput, env: IIssueBuildEnv): string[] =>
  input.pageIds ?? (env.page ? [env.page.pageId] : []);

export const createCoreRuleIssuer = (rules: readonly IResolvedRule[]): ICoreRuleIssuer => {
  const byId = new Map(rules.map((resolved) => [resolved.rule.meta.id, resolved]));
  return {
    issue: (ruleId: string, input: IIssueInput, env: IIssueBuildEnv): IIssue | null => {
      const resolved = byId.get(ruleId);
      if (!resolved) {
        return null;
      }
      const snapshot = primarySnapshot(env, pagesOf(input, env));
      const severity = levelFor(resolved, snapshot?.pageId ?? null, snapshot?.url ?? null);
      if (!severity) {
        return null;
      }
      const meta = resolved.rule.meta;
      return buildIssue(input, { ruleId, category: meta.category, severity, why: meta.docs.why, source: 'rule' }, env);
    },
  };
};
