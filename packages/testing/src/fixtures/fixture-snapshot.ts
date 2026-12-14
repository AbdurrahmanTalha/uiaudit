import { snapshotPage } from '@uiaudit/capture';
import type { IPageSnapshot, IViewport } from '@uiaudit/core';
import type { Page } from 'playwright';
import type { IRenderFixtureOptions } from '../types/index';

export const snapshotFixturePage = (
  page: Page,
  pageId: string,
  viewport: IViewport,
  options: IRenderFixtureOptions,
): Promise<IPageSnapshot> =>
  snapshotPage(page, {
    pageId,
    viewport,
    extractors: options.extractors ?? [],
    context: options.context ?? null,
    states: options.states ?? false,
    a11y: options.a11y ?? false,
    screenshots: false,
  });
