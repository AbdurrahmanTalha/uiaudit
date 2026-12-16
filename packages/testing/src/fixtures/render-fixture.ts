import type { IFlowRun, IPageSnapshot, IViewport } from '@uiaudit/core';
import type { BrowserContext } from 'playwright';
import type {
  IFixtureHarness,
  IFixtureLocation,
  IRenderedFixture,
  IRenderFixtureOptions,
  IViewportRender,
} from '../types/index';
import { fixturePageUrl, writeFixturePages } from './fixture-document';
import { runFixtureFlow } from './fixture-flows';
import { acquireHarness } from './fixture-harness';
import { openFixturePage, openViewportContext } from './fixture-page';
import { snapshotFixturePage } from './fixture-snapshot';

const snapshotEachPage = async (
  context: BrowserContext,
  viewport: IViewport,
  location: IFixtureLocation,
  options: IRenderFixtureOptions,
): Promise<IPageSnapshot[]> => {
  const snapshots: IPageSnapshot[] = [];

  for (const pageId of Object.keys(options.pages)) {
    const page = await openFixturePage(context, fixturePageUrl(location, pageId));

    try {
      snapshots.push(await snapshotFixturePage(page, pageId, viewport, options));
    } finally {
      await page.close().catch(() => undefined);
    }
  }

  return snapshots;
};

const runEachFlow = async (
  context: BrowserContext,
  viewport: IViewport,
  location: IFixtureLocation,
  options: IRenderFixtureOptions,
): Promise<IFlowRun[]> => {
  const runs: IFlowRun[] = [];

  for (const flow of options.flows ?? []) {
    runs.push(await runFixtureFlow(context, flow, viewport, location, options));
  }

  return runs;
};

const renderViewport = async (
  harness: IFixtureHarness,
  viewport: IViewport,
  location: IFixtureLocation,
  options: IRenderFixtureOptions,
): Promise<IViewportRender> => {
  const context = await openViewportContext(harness.browser, viewport);

  try {
    const pages = await snapshotEachPage(context, viewport, location, options);
    const flows = await runEachFlow(context, viewport, location, options);

    return { pages, flows };
  } finally {
    await context.close().catch(() => undefined);
  }
};

export const renderFixture = async (options: IRenderFixtureOptions): Promise<IRenderedFixture> => {
  const harness = await acquireHarness();
  const location = await writeFixturePages(harness, options.pages, options.css);
  const renders: IViewportRender[] = [];

  for (const viewport of options.viewports) {
    renders.push(await renderViewport(harness, viewport, location, options));
  }

  return {
    pages: renders.flatMap((render) => render.pages),
    flows: renders.flatMap((render) => render.flows),
    location,
  };
};
