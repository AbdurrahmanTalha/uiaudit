import { defineRule } from '@uiaudit/core';
import type { IFlowRun } from '@uiaudit/core';
import { AI_CATEGORY_COMMUNICATIONAL, FLOW_WALKTHROUGH_PROMPT, FLOW_WALKTHROUGH_RULE_ID } from '../constants/index.js';
import type { TFlowWalkthrough, TFlowWalkthroughOptions, TWalkthroughIssue, TWalkthroughStep } from '../types/index.js';
import { flowWalkthroughOptionsSchema, flowWalkthroughSchema } from '../validators/index.js';
import { confidenceOf, onceEach, ruleLlm } from './rule-llm.js';

const stepKey = (step: TWalkthroughStep, issue: TWalkthroughIssue): string => `step:${step.stepIndex}:${issue.question}`;

export const flowWalkthroughKeys = (value: unknown): string[] =>
  (value as TFlowWalkthrough).steps.flatMap((step) => step.issues.map((issue) => stepKey(step, issue)));

const stepPageId = (flow: IFlowRun, step: TWalkthroughStep): string => flow.steps[step.stepIndex]?.pageId ?? step.pageId;

export const flowWalkthrough = defineRule<TFlowWalkthroughOptions>({
  meta: {
    id: FLOW_WALKTHROUGH_RULE_ID,
    category: AI_CATEGORY_COMMUNICATIONAL,
    description: 'Step-by-step cognitive walkthrough of each flow against its goal and audience.',
    defaultSeverity: 'warning',
    scope: 'flow',
    options: flowWalkthroughOptionsSchema,
    requires: ['flows', 'llm'],
    ai: true,
    docs: {
      why: 'Users move through flows, not single pages. Wording that breaks between steps, or a step that hides what to do next, stops them reaching their goal.',
      bad: 'A "Continue to payment" button that leads to a page titled "Your details".',
      good: 'A "Continue to payment" button that leads to a page titled "Payment".',
    },
  },
  create(ctx) {
    const firstTime = onceEach();
    return {
      async flow(flow) {
        const llm = ruleLlm(ctx);
        if (!llm || !firstTime(flow.name) || flow.steps.length === 0) return;
        const result = await llm.structured(flowWalkthroughSchema, {
          prompt: `${FLOW_WALKTHROUGH_PROMPT}\nFlow goal: ${flow.goal}`,
          flow: flow.name,
          agreementKeys: flowWalkthroughKeys,
        });
        for (const step of result.value.steps) {
          for (const issue of step.issues) {
            const key = stepKey(step, issue);
            ctx.report({
              message: `Step ${step.stepIndex + 1} (${stepPageId(flow, step)}): ${issue.problem}`,
              why: issue.why,
              flow: flow.name,
              pageIds: [stepPageId(flow, step)],
              nodeIds: issue.nodeIds,
              textIds: issue.textIds,
              confidence: confidenceOf(result.agreement, key),
              key,
              data: { question: issue.question, stepIndex: step.stepIndex },
            });
          }
        }
      },
    };
  },
});
