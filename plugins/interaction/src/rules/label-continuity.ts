import type { IFlowRun, IFlowStep, IPageSnapshot, IUINode, TProductContext } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import {
  COMMUNICATIONAL_CATEGORY,
  GENERIC_ACTION_WORDS,
  HEADING_TAG,
  LABEL_CONTINUITY_RULE_ID,
} from '../constants/index';
import type { TLabelContinuityOptions, TSynonymMap } from '../types/index';
import { buildSynonymMap, canonicalWords, meaningfulWords, normalizeLabel, sharesWord, wordsOf } from '../utils/index';
import { labelContinuityOptionsSchema } from '../validators/index';

const glossaryGroups = (context: TProductContext | null): string[][] =>
  (context?.glossary ?? []).map((entry) =>
    [entry.term, ...entry.avoid, entry.short, entry.abbreviation].filter((value): value is string => Boolean(value)),
  );

const firstHeading = (snapshot: IPageSnapshot): string =>
  snapshot.nodes.find((node) => node.tag === HEADING_TAG && node.text.trim() !== '')?.text.trim() ?? '';

const destinationName = (snapshot: IPageSnapshot): string =>
  firstHeading(snapshot) || snapshot.title || snapshot.pageId;

const destinationWords = (snapshot: IPageSnapshot): string[] =>
  meaningfulWords([snapshot.title, firstHeading(snapshot)].join(' '));

const triggerNode = (step: IFlowStep): IUINode | undefined => {
  const label = normalizeLabel(step.triggerLabel ?? '');

  return step.snapshot.nodes.find((node) => node.interactive && normalizeLabel(node.text) === label);
};

export const labelContinuity = defineRule<TLabelContinuityOptions>({
  meta: {
    id: LABEL_CONTINUITY_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'The control that moves a flow forward should name the page it leads to.',
    defaultSeverity: 'warning',
    scope: 'flow',
    options: labelContinuityOptionsSchema,
    requires: ['flows'],
    fixable: 'suggestion',
    docs: {
      why: 'When a button promises one thing and the next page is titled something else, users doubt they are in the right place.',
      bad: '"Continue to payment" opens a page titled "Checkout".',
      good: '"Continue to payment" opens a page titled "Payment".',
    },
  },
  create(ctx) {
    const ignored = new Set([...GENERIC_ACTION_WORDS, ...ctx.options.ignoreWords.flatMap(wordsOf)]);
    const synonyms: TSynonymMap = buildSynonymMap([...glossaryGroups(ctx.context), ...ctx.options.synonyms]);

    const checkTransition = (flow: IFlowRun, step: IFlowStep, next: IFlowStep): void => {
      const label = step.triggerLabel?.trim();

      if (!label || step.error) {
        return;
      }

      const labelWords = canonicalWords(meaningfulWords(label, ignored), synonyms);

      if (labelWords.size === 0) {
        return;
      }

      if (sharesWord(labelWords, canonicalWords(destinationWords(next.snapshot), synonyms))) {
        return;
      }

      const destination = destinationName(next.snapshot);
      const trigger = triggerNode(step);

      ctx.report({
        message: `"${label}" leads to '${destination}', which shares no words with the label`,
        ...(trigger ? { nodeIds: [trigger.id] } : {}),
        pageIds: [step.pageId, next.pageId],
        flow: flow.name,
        fix: {
          kind: 'suggestion',
          text: `Name the control after its destination, or title the next page to match "${label}".`,
        },
        data: { label, destination, from: step.pageId, to: next.pageId },
        key: `${flow.name}|${step.pageId}|${next.pageId}`,
      });
    };

    return {
      flow(flow: IFlowRun) {
        flow.steps.forEach((step, index) => {
          const next = flow.steps[index + 1];

          if (next) {
            checkTransition(flow, step, next);
          }
        });
      },
    };
  },
});
