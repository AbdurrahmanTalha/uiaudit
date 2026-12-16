import type { IFlowRun } from '@uiaudit/core';
import { defineRule } from '@uiaudit/core';

const failedStep = (flow: IFlowRun) => flow.steps.find((step) => step.error !== undefined);

export const flowDeadEnd = defineRule({
  meta: {
    id: 'acme/flow-dead-end',
    category: 'communicational',
    description: 'Every flow step can be completed',
    defaultSeverity: 'error',
    scope: 'flow',
    requires: ['flows'],
    docs: { why: 'Users get stuck when a step cannot be completed.' },
  },
  create: (ctx) => ({
    flow(flow) {
      const step = failedStep(flow);

      if (step) {
        ctx.report({
          message: `Flow '${flow.name}' stops at '${step.pageId}': ${step.error}`,
          flow: flow.name,
          pageIds: [step.pageId],
        });

        return;
      }

      const reached = flow.steps.map((entry) => entry.snapshot.title).join(' > ');

      if (flow.steps.length < 2) {
        ctx.report({ message: `Flow '${flow.name}' only reached ${reached}`, flow: flow.name });
      }
    },
  }),
});
