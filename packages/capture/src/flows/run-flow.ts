import type { IFlowRun, TFlowDef } from '@uiaudit/core';
import type { Page } from 'playwright';
import { assertOkResponse, gotoAndSettle, waitForSelectorIfAny } from '../browser/index';
import { snapshotPage } from '../snapshot/index';
import { landedOnLoginPage, reportLoginRedirect, runInTaskPage, snapshotOptionsFor, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { walkFlowSteps } from './walk-flow-steps';

const flowScreenshotName = (flow: TFlowDef, stepIndex: number, pageId: string, task: ICaptureTask): string =>
  [flow.name, String(stepIndex + 1), pageId, task.viewport.name, task.resolved.profile].filter(Boolean).join('-');

const flowOf = (task: ICaptureTask): TFlowDef => {
  const flow = task.resolved.target.flow;

  if (!flow) {
    throw new Error(`Target '${task.resolved.target.id}' is not a flow`);
  }

  return flow;
};

const runFlowOnPage = async (run: ICaptureRun, task: ICaptureTask, page: Page): Promise<void> => {
  const flow = flowOf(task);
  const { target, profile } = task.resolved;

  const response = await gotoAndSettle(page, task.resolved.url, timeoutOf(run.options));

  if (profile && landedOnLoginPage(run, page, profile)) {
    return reportLoginRedirect(run, profile, target.id);
  }

  assertOkResponse(response);

  await waitForSelectorIfAny(page, target.waitFor, timeoutOf(run.options));

  const flowRun: IFlowRun = {
    name: flow.name,
    goal: flow.goal,
    viewport: task.viewport,
    steps: await walkFlowSteps(page, flow, (pageId, stepIndex) =>
      snapshotPage(page, {
        ...snapshotOptionsFor(run, task, pageId),
        screenshotName: flowScreenshotName(flow, stepIndex, pageId, task),
      }),
    ),
  };

  run.flows.push(flowRun);

  const brokenStep = flowRun.steps.find((step) => step.error);

  if (brokenStep?.error) {
    run.options.logger?.error(`${target.id} at ${brokenStep.pageId}: ${brokenStep.error}`);
  }
};

export const runFlowTask = (run: ICaptureRun, task: ICaptureTask): Promise<void> =>
  runInTaskPage(run, task, (page) => runFlowOnPage(run, task, page));
