import type { IIssue } from '@uiaudit/core';
import type { IExpectedIssue, IIssueMismatch, TIssueFieldMatcher, TIssueFieldReader } from '../types/index.js';

const FIELD_READERS: Record<keyof IExpectedIssue, TIssueFieldReader> = {
  messageIncludes: (issue) => issue.message,
  nodeCount: (issue) => issue.location.nodeIds.length,
  severity: (issue) => issue.severity,
  ruleId: (issue) => issue.ruleId,
  pageId: (issue) => issue.location.pageId,
  flow: (issue) => issue.flow,
};

const isEqual: TIssueFieldMatcher = (expected, actual) => expected === actual;
const includesText: TIssueFieldMatcher = (expected, actual) => typeof actual === 'string' && actual.includes(String(expected));

const fieldMatcher = (field: keyof IExpectedIssue): TIssueFieldMatcher => (field === 'messageIncludes' ? includesText : isEqual);

const withDefaultRuleId = (expected: IExpectedIssue, ruleId: string): IExpectedIssue => ({ ruleId, ...expected });

const definedFields = (expected: IExpectedIssue): (keyof IExpectedIssue)[] =>
  (Object.keys(expected) as (keyof IExpectedIssue)[]).filter((field) => expected[field] !== undefined);

const mismatchesFor = (expected: IExpectedIssue, issue: IIssue, index: number): IIssueMismatch[] =>
  definedFields(expected)
    .map((field) => ({ index, field, expected: expected[field], actual: FIELD_READERS[field](issue), issue }))
    .filter((candidate) => !fieldMatcher(candidate.field)(candidate.expected, candidate.actual));

export const findIssueMismatches = (expected: IExpectedIssue[], actual: IIssue[], ruleId: string): IIssueMismatch[] =>
  expected.flatMap((entry, index) => {
    const issue = actual[index];
    return issue ? mismatchesFor(withDefaultRuleId(entry, ruleId), issue, index) : [];
  });

const describeIssue = (issue: IIssue, index: number): string =>
  `  #${index} [${issue.severity}] ${issue.ruleId} on ${issue.location.pageId ?? issue.flow ?? 'site'} (${issue.location.nodeIds.length} nodes): ${issue.message}`;

export const describeIssues = (issues: IIssue[]): string =>
  issues.length === 0 ? '  (no issues)' : issues.map(describeIssue).join('\n');

export const describeMismatch = (mismatch: IIssueMismatch): string =>
  `issue #${mismatch.index} ${mismatch.field}: expected ${JSON.stringify(mismatch.expected)}, got ${JSON.stringify(mismatch.actual)}`;
