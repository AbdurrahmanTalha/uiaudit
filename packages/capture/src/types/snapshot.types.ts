import type { IExtractorDefinition, IPageSnapshot, IViewport, TProductContext } from '@uiaudit/core';

export interface ISnapshotPageOptions {
  pageId: string;
  viewport: IViewport;
  extractors?: IExtractorDefinition<unknown>[];
  context?: TProductContext | null;
  outDir?: string;
  states?: boolean;
  a11y?: boolean;
  screenshots?: boolean;
  profile?: string | null;
  file?: string;
  screenshotName?: string;
  log?: (message: string) => void;
}

export type TSnapshotFlowStep = (pageId: string, stepIndex: number) => Promise<IPageSnapshot>;
