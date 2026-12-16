import type { IIssue } from '@uiaudit/core';
import type { IExpectedIssue } from '../types/index';
import { describeIssues, describeMismatch, findIssueMismatches } from './issue-matching';

export class RuleTesterAssertionError extends Error {
  override name = 'RuleTesterAssertionError';
}

export const assertNoIssues = (actual: IIssue[]): void => {
  if (actual.length === 0) {
    return;
  }

  throw new RuleTesterAssertionError(`Expected no issues, got ${actual.length}:\n${describeIssues(actual)}`);
};

export const assertIssuesMatch = (expected: IExpectedIssue[], actual: IIssue[], ruleId: string): void => {
  if (expected.length !== actual.length) {
    throw new RuleTesterAssertionError(
      `Expected ${expected.length} issues, got ${actual.length}:\n${describeIssues(actual)}`,
    );
  }

  const mismatches = findIssueMismatches(expected, actual, ruleId);

  if (mismatches.length === 0) {
    return;
  }

  throw new RuleTesterAssertionError(
    `${mismatches.map(describeMismatch).join('\n')}\nActual issues:\n${describeIssues(actual)}`,
  );
};
