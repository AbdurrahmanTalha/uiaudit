import type { IPageSnapshot } from '@uiaudit/core';
import { resolveViewports } from '@uiaudit/core';
import { DEFAULT_PAGE_ID } from '../constants/index';
import type { IRenderSnapshotOptions } from '../types/index';
import { renderFixture } from './render-fixture';

export const renderSnapshot = async (html: string, options: IRenderSnapshotOptions = {}): Promise<IPageSnapshot> => {
  const pageId = options.pageId ?? DEFAULT_PAGE_ID;
  const viewports = resolveViewports(options.viewport ? [options.viewport] : undefined);

  const rendered = await renderFixture({
    pages: { [pageId]: html },
    viewports: viewports.slice(0, 1),
    css: options.css,
    context: options.context,
    extractors: options.extractors,
    states: options.states,
    a11y: options.a11y,
  });

  const [snapshot] = rendered.pages;

  if (!snapshot) {
    throw new Error(`Rendering fixture page '${pageId}' produced no snapshot`);
  }

  return snapshot;
};
