import type { IPageSnapshot, ITextUnit } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { CONTENT_CATEGORY } from '../constants/index';
import type { IEqualityFinding, TInclusiveOptions } from '../types/index';
import { findEqualityIssues, isPrimaryPage, quoted, rewriteFor } from '../utils/index';
import { inclusiveOptionsSchema } from '../validators/index';

const replaceAt = (text: string, finding: IEqualityFinding, replacement: string): string =>
  text.slice(0, finding.offset) + replacement + text.slice(finding.offset + finding.actual.length);

const suggestionText = (finding: IEqualityFinding): string =>
  finding.expected.length > 0
    ? `Consider ${finding.expected.map(quoted).join(', ')}.`
    : 'Consider a more inclusive word.';

export const inclusive = defineRule<TInclusiveOptions>({
  meta: {
    id: 'content/inclusive',
    category: CONTENT_CATEGORY,
    description: 'Avoid gendered, ableist and other non-inclusive language.',
    defaultSeverity: 'warning',
    scope: 'text',
    options: inclusiveOptionsSchema,
    fixable: 'suggestion',
    docs: {
      why: 'Non-inclusive words can make some readers feel the service is not meant for them.',
      bad: '<p>Ask the chairman to sign.</p>',
      good: '<p>Ask the chair to sign.</p>',
    },
  },
  create(ctx) {
    const checkUnit = async (unit: ITextUnit): Promise<void> => {
      for (const finding of await findEqualityIssues(unit.text, ctx.options.ignore, ctx.options.binary)) {
        const replacement = finding.expected[0];
        const rewrite = replacement ? rewriteFor(unit, replaceAt(unit.text, finding, replacement)) : undefined;

        ctx.report({
          message: `${quoted(finding.actual)} may be non-inclusive${replacement ? `; consider ${quoted(replacement)}` : ''}`,
          textIds: [unit.id],
          key: finding.actual.toLowerCase(),
          fix: { kind: 'suggestion', text: suggestionText(finding) },
          ...(rewrite ? { rewrite } : {}),
          data: { actual: finding.actual, expected: finding.expected },
        });
      }
    };

    return {
      async page(page: IPageSnapshot) {
        if (!isPrimaryPage(ctx.session, page)) {
          return;
        }

        for (const unit of page.text) {
          await checkUnit(unit);
        }
      },
    };
  },
});
