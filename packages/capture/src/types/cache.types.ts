import type { IViewport } from '@uiaudit/core';

export interface ICacheKeyInput {
  targetId: string;
  url: string;
  sourceHash: string;
  viewport: IViewport;
  extractors: string[];
  profile: string | null;
  actions: string[];
  waitFor?: string;
  flags: string;
}
