import type { IIssue } from '@uiaudit/core';
import { assertIssuesMatch, assertNoIssues, caseName } from '@uiaudit/testing';
import { describe, expect, it } from 'vitest';

const issueWith = (overrides: Partial<IIssue>): IIssue => ({
  ruleId: 'acme/rule',
  category: 'physical',
  severity: 'warning',
  message: 'Something is off',
  why: '',
  location: {
    pageId: 'index',
    url: null,
    viewport: 'desktop',
    pages: [],
    nodeIds: ['a', 'b'],
    textIds: [],
    selectors: [],
    boxes: [],
  },
  fingerprint: 'f',
  ...overrides,
});

describe('issue assertions', () => {
  it('passes when expectations match in order', () => {
    expect(() =>
      assertIssuesMatch(
        [{ messageIncludes: 'off', nodeCount: 2, severity: 'warning', pageId: 'index' }],
        [issueWith({})],
        'acme/rule',
      ),
    ).not.toThrow();
  });

  it('fails on a count mismatch and lists the actual issues', () => {
    expect(() => assertIssuesMatch([], [issueWith({})], 'acme/rule')).toThrow(
      /Expected 0 issues, got 1[\s\S]*Something is off/,
    );
  });

  it('fails on a field mismatch', () => {
    expect(() => assertIssuesMatch([{ nodeCount: 3 }], [issueWith({})], 'acme/rule')).toThrow(
      /nodeCount: expected 3, got 2/,
    );
  });

  it('defaults the expected rule id to the rule under test', () => {
    expect(() => assertIssuesMatch([{}], [issueWith({ ruleId: 'core/rule-error' })], 'acme/rule')).toThrow(/ruleId/);
  });

  it('fails valid cases that report issues', () => {
    expect(() => assertNoIssues([issueWith({})])).toThrow(/Expected no issues/);
  });

  it('names cases from their name or fixture', () => {
    expect(caseName({ name: 'named' }, 0)).toBe('#1 named');
    expect(caseName({ pages: { a: '', b: '' } }, 1)).toBe('#2 pages: a, b');
  });
});
