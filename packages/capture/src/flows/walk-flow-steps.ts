import type { IFlowStep, TFlowDef } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runActions } from '../actions/index';
import type { IActionOptions, TSnapshotFlowStep } from '../types/index';

export const walkFlowSteps = async (
  page: Page,
  flow: TFlowDef,
  snapshotStep: TSnapshotFlowStep,
  options: IActionOptions = {},
): Promise<IFlowStep[]> => {
  const steps: IFlowStep[] = [];

  for (const [index, definition] of flow.steps.entries()) {
    const step: IFlowStep = { pageId: definition.page, snapshot: await snapshotStep(definition.page, index) };

    steps.push(step);

    const outcome = await runActions(page, definition.do, options);

    if (outcome.actionTaken) {
      step.actionTaken = outcome.actionTaken;
    }

    if (outcome.triggerLabel) {
      step.triggerLabel = outcome.triggerLabel;
    }

    if (outcome.error) {
      step.error = outcome.error;
      break;
    }
  }

  return steps;
};
