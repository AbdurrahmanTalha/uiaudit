import { defineRule } from '@uiaudit/core';
import type { ITextUnit } from '@uiaudit/core';
import { CONTENT_CATEGORY, DESTINATION_ROLES, GENERIC_LABEL_WORDS, SITE_INDEX_ANALYZER_ID, VAGUE_LINK_TEXTS } from '../constants/index.js';
import type { ISiteIndex, ISiteIndexPage, TLabelDestinationOptions } from '../types/index.js';
import { comparableText, contentWordsOf, destinationPage, isAbbreviationOf, primaryTextUnits, quoted } from '../utils/index.js';
import { labelDestinationOptionsSchema } from '../validators/index.js';

const destinationName = (page: ISiteIndexPage): string | null => page.heading ?? (page.title || null);

const isAbbreviationPair = (label: string, heading: string): boolean =>
  isAbbreviationOf(label.trim(), heading) || isAbbreviationOf(heading.trim(), label);

export const labelDestination = defineRule<TLabelDestinationOptions>({
  meta: {
    id: 'content/label-destination',
    category: CONTENT_CATEGORY,
    description: "Link and button text should match the title of the page it leads to.",
    defaultSeverity: 'warning',
    scope: 'site',
    options: labelDestinationOptionsSchema,
    uses: [SITE_INDEX_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'When the page that opens does not match the label, users think they took a wrong turn.',
      bad: '<a href="/checkout">Continue to payment</a> leading to <h1>Checkout</h1>',
      good: '<a href="/checkout">Continue to checkout</a> leading to <h1>Checkout</h1>',
    },
  },
  create(ctx) {
    const ignored = new Set([...GENERIC_LABEL_WORDS, ...ctx.options.ignoreWords.map((word) => word.toLowerCase())]);
    const vague = new Set(VAGUE_LINK_TEXTS);
    const checkUnit = (index: ISiteIndex, unit: ITextUnit): void => {
      const target = destinationPage(index, unit.destination);
      const heading = target ? destinationName(target) : null;
      if (!target || !heading || target.pageId === unit.pageId || vague.has(comparableText(unit.text))) return;
      const labelWords = contentWordsOf(unit.text, ignored);
      if (labelWords.length === 0 || isAbbreviationPair(unit.text, heading)) return;
      const headingWords = new Set(contentWordsOf(heading, ignored));
      if (labelWords.some((word) => headingWords.has(word))) return;
      ctx.report({
        message: `${quoted(unit.text)} leads to a page titled ${quoted(heading)}`,
        textIds: [unit.id],
        key: `${unit.text}|${target.pageId}`,
        fix: { kind: 'suggestion', text: `Make the label and the page title use the same words, for example ${quoted(heading)}.` },
        data: { label: unit.text, destination: target.pageId, heading },
      });
    };
    return {
      siteEnd() {
        const index = ctx.analysis<ISiteIndex>(SITE_INDEX_ANALYZER_ID);
        primaryTextUnits(ctx.session)
          .filter((unit) => DESTINATION_ROLES.has(unit.role))
          .forEach((unit) => checkUnit(index, unit));
      },
    };
  },
});
