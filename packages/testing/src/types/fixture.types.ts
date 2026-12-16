import type { IStaticServer } from '@uiaudit/capture';
import type {
  IExtractorDefinition,
  IFlowRun,
  IPageSnapshot,
  IViewport,
  TFlowDef,
  TProductContext,
  TViewportSpec,
} from '@uiaudit/core';
import type { Browser } from 'playwright';

export type TFixturePages = Record<string, string>;

export interface IFixtureHarness {
  browser: Browser;
  server: IStaticServer;
  root: string;
  nextCaseDirectory(): string;
}

export interface IFixtureLocation {
  directory: string;
  baseUrl: string;
}

export interface IRenderFixtureOptions {
  pages: TFixturePages;
  css?: string;
  viewports: IViewport[];
  flows?: TFlowDef[];
  context?: TProductContext | null;
  extractors?: IExtractorDefinition<unknown>[];
  states?: boolean;
  a11y?: boolean;
}

export interface IViewportRender {
  pages: IPageSnapshot[];
  flows: IFlowRun[];
}

export interface IRenderedFixture {
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  location: IFixtureLocation;
}

export interface IRenderSnapshotOptions {
  pageId?: string;
  css?: string;
  viewport?: TViewportSpec;
  context?: TProductContext | null;
  extractors?: IExtractorDefinition<unknown>[];
  states?: boolean;
  a11y?: boolean;
}
