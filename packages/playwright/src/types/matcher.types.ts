import type { Page } from 'playwright';
import type { IIssue, TRuleSetting } from '@uiaudit/core';

export interface IToBeConsistentOptions {
  rules?: Record<string, TRuleSetting>;
  cwd?: string;
  configPath?: string;
  pageId?: string;
  viewport?: string;
  maxWarnings?: number;
  ai?: boolean;
  states?: boolean;
}

export interface IMatcherState {
  isNot?: boolean;
}

export interface IMatcherResult {
  pass: boolean;
  message: () => string;
  name: string;
  actual: IIssue[];
}

export type TToBeConsistentMatcher = (this: IMatcherState, page: Page, options?: IToBeConsistentOptions) => Promise<IMatcherResult>;

export type TUiauditMatchers = { toBeConsistent: TToBeConsistentMatcher };

export interface IViewportBreakpoint {
  name: string;
  maxWidth: number;
}
