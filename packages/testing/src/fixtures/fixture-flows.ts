import { walkFlowSteps } from '@uiaudit/capture';
import type { IFlowRun, IViewport, TFlowDef } from '@uiaudit/core';
import type { BrowserContext } from 'playwright';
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

export const runFixtureFlow = async (
  context: BrowserContext,
  flow: TFlowDef,
  viewport: IViewport,
  location: IFixtureLocation,
  options: IRenderFixtureOptions,
): Promise<IFlowRun> => {
  const page = await openFixturePage(context, flowStartUrl(flow, location, options));

  try {
    const steps = await walkFlowSteps(page, flow, (pageId) => snapshotFixturePage(page, pageId, viewport, options));

    return { name: flow.name, goal: flow.goal, viewport, steps };
  } finally {
    await page.close().catch(() => undefined);
  }
};
