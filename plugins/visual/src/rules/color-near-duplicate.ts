import { defineRule } from '@uiaudit/core';
import { PHYSICAL_CATEGORY, RULE_IDS, TOKENS_ANALYZER_ID } from '../constants/index';
import type { IColorGroup, ITokenAnalysis, IValueUsage, TColorNearDuplicateOptions } from '../types/index';
import { deltaE, describeColorKey, parseColorKey } from '../utils/index';
import { colorNearDuplicateOptionsSchema } from '../validators/index';

const distance = (first: string, second: string): string =>
  deltaE(parseColorKey(first).hex, parseColorKey(second).hex).toFixed(1);

const isIgnored = (usage: IValueUsage<string>, ignore: readonly string[]): boolean =>
  ignore.some((value) => value.toLowerCase() === parseColorKey(usage.value).hex);

const reportableMembers = (group: IColorGroup, ignore: readonly string[]): IValueUsage<string>[] =>
  group.members.filter((member) => member.count > 0 && !isIgnored(member, ignore));

export const colorNearDuplicate = defineRule<TColorNearDuplicateOptions>({
  meta: {
    id: RULE_IDS.colorNearDuplicate,
    category: PHYSICAL_CATEGORY,
    description: 'Colours that are almost, but not exactly, the same should be one colour.',
    defaultSeverity: 'warning',
    scope: 'site',
    options: colorNearDuplicateOptionsSchema,
    uses: [TOKENS_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'Two colours a few shades apart read as the same intent but look slightly off side by side. They usually come from copy-pasted or eyeballed values and make the palette harder to maintain.',
      bad: '.button { background: #3b82f6 } .link { color: #3a80f4 }',
      good: ':root { --color-primary: #3b82f6 } .button { background: var(--color-primary) } .link { color: var(--color-primary) }',
    },
  },
  create(ctx) {
    const tokens = ctx.analysis<ITokenAnalysis>(TOKENS_ANALYZER_ID);

    const reportMember = (group: IColorGroup, member: IValueUsage<string>): void => {
      const canonical = group.canonical.value;

      ctx.report({
        message: `${describeColorKey(member.value)} is nearly identical to ${describeColorKey(canonical)} (ΔE ${distance(member.value, canonical)})`,
        nodeIds: member.nodeIds,
        pageIds: member.pageIds,
        fix: {
          kind: 'suggestion',
          text: `Use ${tokens.describe('color', canonical)} instead of ${describeColorKey(member.value)}.`,
        },
        data: { color: member.value, canonical, uses: member.count },
        key: member.value,
      });
    };

    return {
      siteEnd() {
        for (const group of tokens.colorGroups(ctx.options.threshold)) {
          for (const member of reportableMembers(group, ctx.options.ignore)) {
            reportMember(group, member);
          }
        }
      },
    };
  },
});
