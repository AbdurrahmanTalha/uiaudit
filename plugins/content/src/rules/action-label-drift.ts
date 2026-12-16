import { defineRule } from '@uiaudit/core';
import {
  CONTENT_CATEGORY,
  MAX_ACTION_LABEL_WORDS,
  RETURN_LABEL_WORDS,
  SITE_INDEX_ANALYZER_ID,
  VAGUE_LINK_TEXTS,
} from '../constants/index';
import type { IActionLabel, ISiteIndex } from '../types/index';
import { comparableText, countBy, displayDestination, plural, quoted, unique, wordsOf } from '../utils/index';

const isReturnLabel = (text: string): boolean =>
  wordsOf(text).every((word) => RETURN_LABEL_WORDS.has(word.toLowerCase()));

const isVagueLabel = (text: string): boolean => VAGUE_LINK_TEXTS.includes(comparableText(text));

const isComparableLabel = (label: IActionLabel): boolean =>
  label.norm.length > 0 &&
  wordsOf(label.text).length <= MAX_ACTION_LABEL_WORDS &&
  !isReturnLabel(label.text) &&
  !isVagueLabel(label.text);

const pagesOf = (labels: IActionLabel[]): string[] => unique(labels.map((label) => label.pageId));

const distinctLabelsOn = (labels: IActionLabel[], pageId: string): number =>
  new Set(labels.filter((label) => label.pageId === pageId).map((label) => label.norm)).size;

const withoutDeliberateAlternatives = (labels: IActionLabel[]): IActionLabel[] =>
  labels.filter((label) => distinctLabelsOn(labels, label.pageId) === 1);

const labelSummary = ([, labels]: [string, IActionLabel[]]): string =>
  `${quoted(labels[0]?.text ?? '')} (${plural(pagesOf(labels).length, 'page')})`;

const byUsage = (a: [string, IActionLabel[]], b: [string, IActionLabel[]]): number =>
  pagesOf(b[1]).length - pagesOf(a[1]).length || b[1].length - a[1].length || a[0].localeCompare(b[0]);

export const actionLabelDrift = defineRule({
  meta: {
    id: 'content/action-label-drift',
    category: CONTENT_CATEGORY,
    description: 'The same action should have the same label on every page.',
    defaultSeverity: 'warning',
    scope: 'site',
    uses: [SITE_INDEX_ANALYZER_ID],
    fixable: 'suggestion',
    docs: {
      why: 'If the same action is labelled differently, users are not sure it does the same thing.',
      bad: 'Home: <a href="/book">Book now</a>, Prices: <a href="/book">Reserve a slot</a>',
      good: 'Home: <a href="/book">Book now</a>, Prices: <a href="/book">Book now</a>',
    },
  },
  create(ctx) {
    const checkAction = (destination: string, labels: IActionLabel[]): void => {
      const usable = withoutDeliberateAlternatives(labels.filter(isComparableLabel));
      const variants = [...countBy(usable, (label) => label.norm).entries()].sort(byUsage);

      if (variants.length < 2 || pagesOf(usable).length < 2) {
        return;
      }

      const [preferred, ...others] = variants;
      const preferredText = preferred?.[1][0]?.text ?? '';
      const drifting = others.flatMap(([, group]) => group);

      ctx.report({
        message: `The action leading to ${displayDestination(destination)} is labelled ${variants.length} ways: ${variants.map(labelSummary).join(', ')}`,
        textIds: drifting.map((label) => label.unitId),
        pageIds: pagesOf(drifting),
        key: destination,
        fix: { kind: 'suggestion', text: `Use ${quoted(preferredText)} everywhere this action appears.` },
        data: {
          destination,
          labels: variants.map(([norm, group]) => ({ label: group[0]?.text ?? norm, pages: pagesOf(group) })),
        },
      });
    };

    return {
      siteEnd() {
        const index = ctx.analysis<ISiteIndex>(SITE_INDEX_ANALYZER_ID);

        for (const [destination, labels] of Object.entries(index.actions)) {
          checkAction(destination, labels);
        }
      },
    };
  },
});
