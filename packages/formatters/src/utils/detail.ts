import type { IIssue } from '@uiaudit/core';
import { STYLISH_MAX_SELECTORS, STYLISH_SEPARATOR } from '../constants/index';

export const selectorSummary = (selectors: string[]): string | null => {
  if (selectors.length === 0) {
    return null;
  }

  const shown = selectors.slice(0, STYLISH_MAX_SELECTORS).join(', ');
  const hidden = selectors.length - STYLISH_MAX_SELECTORS;

  return hidden > 0 ? `${shown} +${hidden} more` : shown;
};

export const issueDetail = (issue: IIssue): string => {
  const parts = [
    issue.fix?.text ?? null,
    issue.rewrite ? `suggestion: "${issue.rewrite.after}"` : null,
    issue.rewrite ? null : selectorSummary(issue.location.selectors),
  ];

  return parts.filter((part): part is string => Boolean(part)).join(STYLISH_SEPARATOR);
};
