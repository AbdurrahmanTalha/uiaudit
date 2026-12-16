import { defineFormatter, type IIssue, type ILintResult } from '@uiaudit/core';
import { createColors } from 'picocolors';
import {
  COMPACT_DETAIL_INDENT,
  COMPACT_MAX_MESSAGE_WIDTH,
  COMPACT_RULE_GAP,
  TERMINAL_INDENT,
  TERMINAL_SEVERITY_WIDTH,
} from '../constants/index';
import type { IIssueGroup, TColors } from '../types/index';
import { groupIssues, issueDetail, nonEmptyGroups, noticeLines, severityPainter, summaryLine } from '../utils/index';

const messageColumnWidth = (groups: IIssueGroup[]): number => {
  const lengths = groups.flatMap((group) => group.issues.map((issue) => issue.message.length));

  return Math.min(COMPACT_MAX_MESSAGE_WIDTH, Math.max(0, ...lengths));
};

const issueLines = (issue: IIssue, width: number, colors: TColors): string[] => {
  const severity = severityPainter(colors, issue.severity)(issue.severity.padEnd(TERMINAL_SEVERITY_WIDTH));
  const message = issue.message.padEnd(width);
  const headline = `${TERMINAL_INDENT}${severity}${message}${COMPACT_RULE_GAP}${colors.dim(issue.ruleId)}`;
  const detail = issueDetail(issue);

  return detail ? [headline, `${COMPACT_DETAIL_INDENT}${colors.dim(detail)}`] : [headline];
};

const groupLines = (group: IIssueGroup, width: number, colors: TColors): string[] => [
  colors.underline(group.label),
  ...group.issues.flatMap((issue) => issueLines(issue, width, colors)),
  '',
];

export const renderCompact = (result: ILintResult, cwd: string, color: boolean): string => {
  const colors = createColors(color);
  const groups = nonEmptyGroups(groupIssues(result, cwd));
  const width = messageColumnWidth(groups);

  const lines = [
    ...groups.flatMap((group) => groupLines(group, width, colors)),
    ...noticeLines(result, colors),
    summaryLine(result, colors),
  ];

  return `${lines.join('\n')}\n`;
};

export const compact = defineFormatter({
  id: 'compact',
  format: (result, ctx) => renderCompact(result, ctx.cwd, ctx.color),
});
