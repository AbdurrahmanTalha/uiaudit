import type { IPageSnapshot, IResolvedRule, IRuleInstance, TSeverity } from '../types/index';
import { matchesPagePatterns, mildestSeverity } from '../utils/index';

export const governingVariantIndex = (resolved: IResolvedRule, pageId: string, url: string): number => {
  for (let index = resolved.variants.length - 1; index > 0; index--) {
    const pages = resolved.variants[index]?.pages;
    if (pages && matchesPagePatterns(pages, pageId, url)) {
      return index;
    }
  }
  return 0;
};

export const isInstanceActiveOn = (instance: IRuleInstance, page: IPageSnapshot): boolean =>
  governingVariantIndex(instance.resolved, page.pageId, page.url) === instance.variantIndex;

const effectiveSeverity = (resolved: IResolvedRule, level: TSeverity, aiCeiling: TSeverity): TSeverity =>
  resolved.rule.meta.ai ? mildestSeverity(level, aiCeiling) : level;

export const createRuleInstances = (rules: IResolvedRule[], aiCeiling: TSeverity): IRuleInstance[] =>
  rules.flatMap((resolved) =>
    resolved.variants.flatMap((variant, variantIndex): IRuleInstance[] =>
      variant.level === 'off'
        ? []
        : [
            {
              ruleId: resolved.rule.meta.id,
              rule: resolved.rule,
              plugin: resolved.plugin,
              resolved,
              variantIndex,
              severity: effectiveSeverity(resolved, variant.level, aiCeiling),
              options: variant.options,
            },
          ],
    ),
  );
