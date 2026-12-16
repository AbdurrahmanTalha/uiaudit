import type { ICaptureError, ICaptureOptions, IFlowRun, IPageSnapshot, ITarget, IViewport } from '@uiaudit/core';
import type { Browser } from 'playwright';
import type { IResolvedSession } from './auth.types';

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
  pages: IPageSnapshot[];
  flows: IFlowRun[];
  errors: ICaptureError[];
}

export interface ICaptureTask {
  resolved: IResolvedTarget;
  viewport: IViewport;
}
