import type { IFlowRun, IFlowStep, TFlowDef } from '@uiaudit/core';
import type { Page } from 'playwright';
import { runActions } from '../actions/index';
import { gotoAndSettle, waitForSelectorIfAny } from '../browser/index';
import { snapshotPage } from '../snapshot/index';
import { landedOnLoginPage, openTaskPage, reportLoginRedirect, timeoutOf } from '../tasks/index';
import type { ICaptureRun, ICaptureTask } from '../types/index';
import { errorMessage } from '../utils/index';

const flowScreenshotName = (flow: TFlowDef, stepIndex: number, pageId: string, task: ICaptureTask): string =>
  [flow.name, String(stepIndex + 1), pageId, task.viewport.name, task.resolved.profile].filter(Boolean).join('-');

const snapshotStep = (run: ICaptureRun, task: ICaptureTask, page: Page, flow: TFlowDef, stepIndex: number) => {
  const pageId = flow.steps[stepIndex].page;

  return snapshotPage(page, {
    pageId,
    viewport: task.viewport,
    extractors: run.options.extractors,
    context: run.options.context,
    outDir: run.options.outDir,
    states: run.options.states,
    a11y: run.options.a11y,
    screenshots: run.options.screenshots,
    profile: task.resolved.profile,
    file: task.resolved.file,
    screenshotName: flowScreenshotName(flow, stepIndex, pageId, task),
    log: run.options.log,
  });
};

const runSteps = async (run: ICaptureRun, task: ICaptureTask, page: Page, flow: TFlowDef): Promise<IFlowStep[]> => {
  const steps: IFlowStep[] = [];

  for (let index = 0; index < flow.steps.length; index++) {
    const definition = flow.steps[index];
    const step: IFlowStep = { pageId: definition.page, snapshot: await snapshotStep(run, task, page, flow, index) };

    steps.push(step);

    const outcome = await runActions(page, definition.do);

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

  await gotoAndSettle(page, task.resolved.url, timeoutOf(run.options));

  if (profile && landedOnLoginPage(run, page, profile)) {
    return reportLoginRedirect(run, profile, target.id);
  }

  await waitForSelectorIfAny(page, target.waitFor, timeoutOf(run.options));

  const flowRun: IFlowRun = {
    name: flow.name,
    goal: flow.goal,
    viewport: task.viewport,
    steps: await runSteps(run, task, page, flow),
  };

  run.flows.push(flowRun);
};

export const runFlowTask = async (run: ICaptureRun, task: ICaptureTask): Promise<void> => {
  const { context, page } = await openTaskPage(run, task.viewport, task.resolved.profile);

  try {
    await runFlowOnPage(run, task, page);
  } catch (error) {
    run.errors.push({ code: 'capture-failed', message: errorMessage(error), target: task.resolved.target.id });
  } finally {
    await context.close().catch(() => undefined);
  }
};
