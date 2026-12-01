import type { Browser } from 'playwright';
import type { ICaptureError, ICaptureOptions, IFlowRun, IPageSnapshot, ITarget, IViewport } from '@uiaudit/core';
import type { IResolvedSession } from './auth.types.js';
import type { ISnapshotCache } from './cache-store.types.js';

export interface IResolvedTarget {
  target: ITarget;
  url: string;
  file?: string;
  profile: string | null;
}

export interface ICaptureRun {
  browser: Browser;
  options: ICaptureOptions;
  sessions: Map<string, IResolvedSession>;
  cache: ISnapshotCache | null;
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  errors: ICaptureError[];
}

export interface ICaptureTask {
  resolved: IResolvedTarget;
  viewport: IViewport;
}
