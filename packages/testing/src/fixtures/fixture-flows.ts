import { runActions } from '@uiaudit/capture';
import type { IFlowRun, IFlowStep, IViewport, TFlowDef } from '@uiaudit/core';
import type { BrowserContext, Page } from 'playwright';
import type { IFixtureLocation, IRenderFixtureOptions } from '../types/index';
import { fixturePageUrl } from './fixture-document';
import { openFixturePage } from './fixture-page';
import { snapshotFixturePage } from './fixture-snapshot';

const isAbsoluteUrl = (value: string): boolean => /^[a-z][a-z\d+.-]*:/i.test(value);

const flowStartUrl = (flow: TFlowDef, location: IFixtureLocation, options: IRenderFixtureOptions): string => {
  const start = flow.start ?? flow.steps[0].page;
  if (start in options.pages) {
    return fixturePageUrl(location, start);
  }
  if (isAbsoluteUrl(start)) {
    return start;
  }
  return `${location.baseUrl}/${start.replace(/^\/+/, '')}`;
};

const walkFlowSteps = async (
  page: Page,
  flow: TFlowDef,
  viewport: IViewport,
  options: IRenderFixtureOptions,
): Promise<IFlowStep[]> => {
  const steps: IFlowStep[] = [];
  for (const definition of flow.steps) {
    const step: IFlowStep = {
      pageId: definition.page,
      snapshot: await snapshotFixturePage(page, definition.page, viewport, options),
    };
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

export const runFixtureFlow = async (
  context: BrowserContext,
  flow: TFlowDef,
  viewport: IViewport,
  location: IFixtureLocation,
  options: IRenderFixtureOptions,
): Promise<IFlowRun> => {
  const page = await openFixturePage(context, flowStartUrl(flow, location, options));
  try {
    return { name: flow.name, goal: flow.goal, viewport, steps: await walkFlowSteps(page, flow, viewport, options) };
  } finally {
    await page.close().catch(() => undefined);
  }
};
