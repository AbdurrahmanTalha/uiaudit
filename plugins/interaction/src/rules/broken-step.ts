import type { IFlowRun, IFlowStep, IPageSnapshot } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';
import { BROKEN_STEP_RULE_ID, COMMUNICATIONAL_CATEGORY } from '../constants/index';
import type { TBrokenStepOptions } from '../types/index';
import { brokenStepOptionsSchema } from '../validators/index';

const visibleContent = (snapshot: IPageSnapshot): string =>
  snapshot.nodes.map((node) => `${node.path}|${node.text}`).join('\n');

const didNothing = (step: IFlowStep, next: IFlowStep | undefined): next is IFlowStep =>
  next !== undefined &&
  step.actionTaken !== undefined &&
  next.pageId !== step.pageId &&
  next.snapshot.url === step.snapshot.url &&
  visibleContent(next.snapshot) === visibleContent(step.snapshot);

export const brokenStep = defineRule<TBrokenStepOptions>({
  meta: {
    id: BROKEN_STEP_RULE_ID,
    category: COMMUNICATIONAL_CATEGORY,
    description: 'Every action in a flow should work and move the user forward.',
    defaultSeverity: 'error',
    scope: 'flow',
    options: brokenStepOptionsSchema,
    requires: ['flows'],
    docs: {
      why: 'A step that fails or does nothing blocks users from finishing the task the flow represents.',
      bad: 'The "Continue" button is missing on the cart page, so checkout cannot proceed.',
      good: 'Each step of the checkout flow reaches the next page.',
    },
  },
  create(ctx) {
    const reportError = (flow: IFlowRun, step: IFlowStep, index: number): void =>
      ctx.report({
        message: `Flow '${flow.name}' broke at step ${index + 1} on '${step.pageId}': ${step.error}`,
        pageIds: [step.pageId],
        flow: flow.name,
        data: { step: index + 1, action: step.actionTaken ?? null },
        key: `${flow.name}|${index}|error`,
      });

    const reportNoChange = (flow: IFlowRun, step: IFlowStep, next: IFlowStep, index: number): void =>
      ctx.report({
        message: `Flow '${flow.name}' step ${index + 1} on '${step.pageId}': "${step.actionTaken}" did nothing, so '${next.pageId}' was never reached`,
        pageIds: [step.pageId],
        flow: flow.name,
        data: { step: index + 1, action: step.actionTaken ?? null, expected: next.pageId },
        key: `${flow.name}|${index}|no-change`,
      });

    return {
      flow(flow: IFlowRun) {
        flow.steps.forEach((step, index) => {
          const next = flow.steps[index + 1];

          if (step.error) {
            reportError(flow, step, index);
          } else if (ctx.options.detectNoChange && didNothing(step, next)) {
            reportNoChange(flow, step, next, index);
          }
        });
      },
    };
  },
});
