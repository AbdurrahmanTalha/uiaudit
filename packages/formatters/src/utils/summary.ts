import type { IIssue, ILintResult, TSeverity } from '@uiaudit/core';
import { CAPTURE_NOTICE_PREFIX } from '@uiaudit/core';
import { SEVERITY_ORDER, SEVERITY_PLURAL, SEVERITY_SINGULAR } from '../constants/index';
import type { TSeverityCounts } from '../types/index';

export const hasCaptureFailures = (result: ILintResult): boolean =>
  result.notices.some((notice) => notice.startsWith(CAPTURE_NOTICE_PREFIX));

export const pluralize = (count: number, singular: string, plural: string): string =>
  `${count} ${count === 1 ? singular : plural}`;

export const countSeverities = (issues: IIssue[]): TSeverityCounts => {
  const counts: TSeverityCounts = { error: 0, warning: 0, info: 0 };

  for (const issue of issues) {
    counts[issue.severity] += 1;
  }

  return counts;
};

export const severityCount = (severity: TSeverity, count: number): string =>
  pluralize(count, SEVERITY_SINGULAR[severity], SEVERITY_PLURAL[severity]);

export const severityBreakdown = (counts: TSeverityCounts): string =>
  SEVERITY_ORDER.filter((severity) => severity !== 'info' || counts.info > 0)
    .map((severity) => severityCount(severity, counts[severity]))
    .join(', ');

export const issueCountText = (issues: IIssue[]): string =>
  `${pluralize(issues.length, 'issue', 'issues')} (${severityBreakdown(countSeverities(issues))})`;

export const formatDuration = (ms: number): string => `${(Math.max(0, ms) / 1000).toFixed(1)}s`;

export const runFacts = (result: ILintResult): string[] => [
  `${result.summary.suppressed} suppressed`,
  pluralize(result.summary.staleSuppressions, 'stale suppression', 'stale suppressions'),
  pluralize(result.summary.pages, 'page', 'pages'),
  formatDuration(result.summary.durationMs),
];
