import { defineRule, type IPageSnapshot } from '@uiaudit/core';
import { PHYSICAL_CATEGORY, RULE_IDS, TOKENS_ANALYZER_ID } from '../constants/index.js';
import { findUnevenGaps, listSiblingGaps } from '../layout/index.js';
import type { ITokenAnalysis, IUnevenGap, TSiblingSpacingOptions } from '../types/index.js';
import { childrenByParent, describeNode, formatPx, isLaidOutBox, isMultipleOf } from '../utils/index.js';
import { siblingSpacingOptionsSchema } from '../validators/index.js';

const preferOnScale = (tokens: ITokenAnalysis) => (sizes: number[]): number => {
  const onScale = sizes.filter((size) => isMultipleOf(size, tokens.spacing.base));
  const candidates = onScale.length > 0 ? onScale : sizes;
  return Math.min(...candidates);
};

const unevenGapsOn = (page: IPageSnapshot, options: TSiblingSpacingOptions, tokens: ITokenAnalysis): IUnevenGap[] =>
  [...childrenByParent(page.nodes.filter(isLaidOutBox)).values()].flatMap((siblings) =>
    findUnevenGaps(listSiblingGaps(siblings, options.minSiblings), options.tolerance, preferOnScale(tokens)),
  );

const unevenMessage = ({ gap, expected }: IUnevenGap): string =>
  `${gap.axis === 'vertical' ? 'Vertical' : 'Horizontal'} gap of ${formatPx(gap.size)} between ${describeNode(gap.before)} and ${describeNode(gap.after)}; sibling items use ${formatPx(expected)}`;

export const siblingSpacing = defineRule<TSiblingSpacingOptions>({
  meta: {
    id: RULE_IDS.siblingSpacing,
    category: PHYSICAL_CATEGORY,
    description: 'Repeated sibling items (cards, list items, buttons) should be evenly spaced.',
    defaultSeverity: 'warning',
    scope: 'page',
    options: siblingSpacingOptionsSchema,
    uses: [TOKENS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'Uneven gaps between items of the same kind suggest a grouping that does not exist, and make lists and grids look careless.',
      bad: '<li style="margin-bottom: 16px">A</li><li style="margin-bottom: 24px">B</li><li>C</li>',
      good: '<ul style="display: grid; gap: 16px"><li>A</li><li>B</li><li>C</li></ul>',
    },
  },
  create(ctx) {
    const tokens = ctx.analysis<ITokenAnalysis>(TOKENS_ANALYZER_ID);
    return {
      page(page) {
        for (const uneven of unevenGapsOn(page, ctx.options, tokens)) {
          ctx.report({
            message: unevenMessage(uneven),
            nodeIds: [uneven.gap.before.id, uneven.gap.after.id],
            fix: {
              kind: 'suggestion',
              text: `Use ${tokens.describe('spacing', uneven.expected)} between these items, ideally with a single gap on the parent.`,
            },
            data: { axis: uneven.gap.axis, size: uneven.gap.size, expected: uneven.expected },
          });
        }
      },
    };
  },
});
