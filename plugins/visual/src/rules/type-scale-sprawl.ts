import { defineRule, type IIssueInput } from '@uiaudit/core';
import { PHYSICAL_CATEGORY, RULE_IDS, TOKENS_ANALYZER_ID } from '../constants/index';
import type { ITokenAnalysis, IValueUsage, TTypeScaleSprawlOptions } from '../types/index';
import { formatPx } from '../utils/index';
import { typeScaleSprawlOptionsSchema } from '../validators/index';

const nodeIdsOf = <T>(usages: readonly IValueUsage<T>[]): string[] => [
  ...new Set(usages.flatMap((usage) => usage.nodeIds)),
];

const pageIdsOf = <T>(usages: readonly IValueUsage<T>[]): string[] => [
  ...new Set(usages.flatMap((usage) => usage.pageIds)),
];

const bySize = (usages: readonly IValueUsage<number>[]): IValueUsage<number>[] =>
  [...usages].sort((first, second) => first.value - second.value);

const tooManySizes = (tokens: ITokenAnalysis, max: number): IIssueInput | null => {
  const usages = tokens.fontSizes.usages;

  if (usages.length <= max) {
    return null;
  }

  const rare = usages.slice(max);

  return {
    message: `${usages.length} font sizes in use (max ${max}): ${bySize(usages)
      .map((usage) => formatPx(usage.value))
      .join(', ')}`,
    nodeIds: nodeIdsOf(rare),
    pageIds: pageIdsOf(usages),
    fix: {
      kind: 'suggestion',
      text: `Keep a type scale of at most ${max} sizes, e.g. ${bySize(usages.slice(0, max))
        .map((usage) => tokens.describe('fontSize', usage.value))
        .join(', ')}.`,
    },
    data: { sizes: usages.map((usage) => usage.value) },
    key: 'sizes',
  };
};

const tooManyFamilies = (tokens: ITokenAnalysis, max: number): IIssueInput | null => {
  const usages = tokens.fontFamilies;

  if (usages.length <= max) {
    return null;
  }

  return {
    message: `${usages.length} font families in use (max ${max}): ${usages.map((usage) => usage.value).join(', ')}`,
    nodeIds: nodeIdsOf(usages.slice(max)),
    pageIds: pageIdsOf(usages),
    fix: {
      kind: 'suggestion',
      text: `Limit typography to ${usages
        .slice(0, max)
        .map((usage) => usage.value)
        .join(', ')}.`,
    },
    data: { families: usages.map((usage) => usage.value) },
    key: 'families',
  };
};

const closePair = (tokens: ITokenAnalysis, smaller: IValueUsage<number>, larger: IValueUsage<number>): IIssueInput => {
  const [rarer, keeper] = smaller.count < larger.count ? [smaller, larger] : [larger, smaller];
  const gap = Number((larger.value - smaller.value).toFixed(2));

  return {
    message: `Font sizes ${formatPx(smaller.value)} and ${formatPx(larger.value)} are only ${formatPx(gap)} apart`,
    nodeIds: rarer.nodeIds,
    pageIds: rarer.pageIds,
    fix: {
      kind: 'suggestion',
      text: `Use ${tokens.describe('fontSize', keeper.value)} instead of ${formatPx(rarer.value)}.`,
    },
    data: { sizes: [smaller.value, larger.value] },
    key: `pair:${smaller.value}:${larger.value}`,
  };
};

const closePairs = (tokens: ITokenAnalysis, minStep: number): IIssueInput[] => {
  const sorted = bySize(tokens.fontSizes.usages);

  return sorted.slice(1).flatMap((larger, index) => {
    const smaller = sorted[index]!;

    return larger.value - smaller.value < minStep ? [closePair(tokens, smaller, larger)] : [];
  });
};

export const typeScaleSprawl = defineRule<TTypeScaleSprawlOptions>({
  meta: {
    id: RULE_IDS.typeScaleSprawl,
    category: PHYSICAL_CATEGORY,
    description: 'Typography should use a small, deliberate set of sizes and families.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: typeScaleSprawlOptionsSchema,
    uses: [TOKENS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'A clear type scale makes hierarchy obvious. Too many sizes, or sizes only a pixel apart, blur the difference between levels and look accidental. Each extra font family adds weight and visual noise.',
      bad: 'h2 { font-size: 21px } h3 { font-size: 20px } p { font-size: 15px } .note { font-size: 14px }',
      good: ':root { --font-size-sm: 14px; --font-size-md: 16px; --font-size-lg: 20px; --font-size-xl: 24px }',
    },
  },
  create(ctx) {
    const tokens = ctx.analysis<ITokenAnalysis>(TOKENS_ANALYZER_ID);

    return {
      siteEnd() {
        const issues = [
          tooManySizes(tokens, ctx.options.maxSizes),
          tooManyFamilies(tokens, ctx.options.maxFamilies),
          ...closePairs(tokens, ctx.options.minStep),
        ];

        for (const issue of issues) {
          if (issue) {
            ctx.report(issue);
          }
        }
      },
    };
  },
});
