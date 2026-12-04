import type { AxeBuilder } from '@axe-core/playwright';
import type { Locator } from 'playwright';

export type TStateTrigger = (locator: Locator) => Promise<void>;
export type TAxeRawResult = Awaited<ReturnType<AxeBuilder['analyze']>>['violations'][number];

export interface IAxeGlobal {
  run(context: Document, options: Record<string, unknown>): Promise<unknown>;
}

export interface IAxeGlobalWindow extends Window {
  axe?: IAxeGlobal;
}

export interface IAxeRawResults {
  violations: TAxeRawResult[];
  incomplete: TAxeRawResult[];
}
