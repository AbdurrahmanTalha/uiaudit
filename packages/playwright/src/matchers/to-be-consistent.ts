import type { Page } from 'playwright';
import { MATCHER_NAME } from '../constants/index';
import type { IMatcherResult, IMatcherState, IToBeConsistentOptions, TUiauditMatchers } from '../types/index';
import { describeIssues } from '../utils/index';
import { lintPage } from './lint-page';

const failureMessage = (count: number, details: string): string =>
  `expected page to be consistent, but uiaudit found ${count} issue(s):\n${details}`;

export async function toBeConsistent(this: IMatcherState, page: Page, options: IToBeConsistentOptions = {}): Promise<IMatcherResult> {
  const run = await lintPage(page, options);
  const issues = run.result.issues;
  const pass = run.exitCode === 0;
  const message = (): string =>
    pass ? `expected page not to be consistent, but uiaudit found no failing issues${issues.length > 0 ? `:\n${describeIssues(issues)}` : ''}` : failureMessage(issues.length, describeIssues(issues));
  return { pass, message, name: MATCHER_NAME, actual: issues };
}

export const uiauditMatchers: TUiauditMatchers = { toBeConsistent };
