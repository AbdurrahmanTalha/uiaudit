import { defineFormatter, type IIssue, type ILintResult, type TSeverity } from '@uiaudit/core';
import { createColors } from 'picocolors';
import {
  STYLISH_CLEAN_TEXT,
  STYLISH_DETAIL_INDENT,
  STYLISH_FAIL_MARK,
  STYLISH_INDENT,
  STYLISH_MAX_MESSAGE_WIDTH,
  STYLISH_NOTICE_MARK,
  STYLISH_PASS_MARK,
  STYLISH_RULE_GAP,
  STYLISH_SEPARATOR,
  STYLISH_SEVERITY_WIDTH,
} from '../constants/index';
import type { IIssueGroup, TColors, TPainter } from '../types/index';
import { countSeverities, groupIssues, issueCountText, issueDetail, nonEmptyGroups, runFacts } from '../utils/index';

const severityPainter = (colors: TColors, severity: TSeverity): TPainter =>
  ({ error: colors.red, warning: colors.yellow, info: colors.blue })[severity];

const messageColumnWidth = (groups: IIssueGroup[]): number => {
  const lengths = groups.flatMap((group) => group.issues.map((issue) => issue.message.length));

  return Math.min(STYLISH_MAX_MESSAGE_WIDTH, Math.max(0, ...lengths));
};

const issueLines = (issue: IIssue, width: number, colors: TColors): string[] => {
  const severity = severityPainter(colors, issue.severity)(issue.severity.padEnd(STYLISH_SEVERITY_WIDTH));
  const message = issue.message.padEnd(width);
  const headline = `${STYLISH_INDENT}${severity}${message}${STYLISH_RULE_GAP}${colors.dim(issue.ruleId)}`;
  const detail = issueDetail(issue);

  return detail ? [headline, `${STYLISH_DETAIL_INDENT}${colors.dim(detail)}`] : [headline];
};

const groupLines = (group: IIssueGroup, width: number, colors: TColors): string[] => [
  colors.underline(group.label),
  ...group.issues.flatMap((issue) => issueLines(issue, width, colors)),
  '',
];

const noticeLines = (result: ILintResult, colors: TColors): string[] =>
  result.notices.length === 0
    ? []
    : [...result.notices.map((notice) => colors.cyan(`${STYLISH_NOTICE_MARK} ${notice}`)), ''];

const summaryLine = (result: ILintResult, colors: TColors): string => {
  const facts = runFacts(result);

  if (result.issues.length === 0) {
    return colors.green(colors.bold([`${STYLISH_PASS_MARK} ${STYLISH_CLEAN_TEXT}`, ...facts].join(STYLISH_SEPARATOR)));
  }

  const text = [`${STYLISH_FAIL_MARK} ${issueCountText(result.issues)}`, ...facts].join(STYLISH_SEPARATOR);
  const painter = countSeverities(result.issues).error > 0 ? colors.red : colors.yellow;

  return painter(colors.bold(text));
};

export const renderStylish = (result: ILintResult, cwd: string, color: boolean): string => {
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

export const stylish = defineFormatter({
  id: 'stylish',
  format: (result, ctx) => renderStylish(result, ctx.cwd, ctx.color),
});
