import type { IIssue, ILintResult } from '@uiaudit/core';

export const issueDocsUrl = (issue: IIssue, result: ILintResult): string | null =>
  result.rules.find((rule) => rule.id === issue.ruleId)?.docsUrl ?? null;
