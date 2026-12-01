import type { IIssue } from '@uiaudit/core';
import { MAX_LISTED_ISSUES } from '../constants/index.js';

const issueLine = (issue: IIssue): string => {
  const where = issue.location.selectors[0];
  return `  ${issue.severity.padEnd(7)} ${issue.message}  ${issue.ruleId}${where ? `\n          ${where}` : ''}`;
};

export const describeIssues = (issues: readonly IIssue[]): string => {
  const listed = issues.slice(0, MAX_LISTED_ISSUES).map(issueLine);
  const more = issues.length > MAX_LISTED_ISSUES ? [`  … and ${issues.length - MAX_LISTED_ISSUES} more`] : [];
  return [...listed, ...more].join('\n');
};
