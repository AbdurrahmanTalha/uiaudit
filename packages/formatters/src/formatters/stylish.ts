import { defineFormatter, type IIssue, type ILintResult } from '@uiaudit/core';
import { createColors } from 'picocolors';
import {
  STYLISH_LABEL_WIDTH,
  STYLISH_NUMBER_GAP,
  STYLISH_SCREENSHOT_HINT,
  TERMINAL_INDENT,
  TERMINAL_SEVERITY_WIDTH,
} from '../constants/index';
import type { IIssueGroup, IIssueRow, TColors } from '../types/index';
import {
  capList,
  elementLabel,
  groupIssues,
  issueDocsUrl,
  nonEmptyGroups,
  noticeLines,
  severityPainter,
  summaryLine,
} from '../utils/index';

const issueRows = (issue: IIssue, docsUrl: string | null): IIssueRow[] => {
  const { elements = [], pages, selectors } = issue.location;

  const rows: IIssueRow[] = [
    { label: 'element', values: capList(elements.map(elementLabel)) },
    { label: 'pages', values: pages.length > 1 ? [capList(pages).join(', ')] : [] },
    { label: 'fix', values: issue.fix ? [issue.fix.text] : [] },
    { label: 'rewrite', values: issue.rewrite ? [`"${issue.rewrite.after}"`] : [] },
    { label: 'where', values: capList(selectors), dim: true },
    { label: 'rule', values: [issue.ruleId], dim: true },
    { label: 'learn', values: docsUrl ? [docsUrl] : [], dim: true },
  ];

  return rows.filter((row) => row.values.length > 0);
};

const rowLines = (row: IIssueRow, indent: string, colors: TColors): string[] =>
  row.values.map((value, index) => {
    const label = (index === 0 ? row.label : '').padEnd(STYLISH_LABEL_WIDTH);

    return `${indent}${colors.dim(label)}${row.dim ? colors.dim(value) : value}`;
  });

const issueLines = (issue: IIssue, number: string, docsUrl: string | null, colors: TColors): string[] => {
  const severity = severityPainter(colors, issue.severity)(issue.severity.padEnd(TERMINAL_SEVERITY_WIDTH));
  const prefix = `${TERMINAL_INDENT}${number}${STYLISH_NUMBER_GAP}`;
  const indent = ' '.repeat(prefix.length);

  return [
    `${prefix}${severity}${colors.bold(issue.message)}`,
    ...issueRows(issue, docsUrl).flatMap((row) => rowLines(row, indent, colors)),
    '',
  ];
};

const groupLines = (group: IIssueGroup, result: ILintResult, colors: TColors): string[] => {
  const numberWidth = String(group.issues.length).length;

  return [
    colors.underline(group.label),
    '',
    ...group.issues.flatMap((issue, index) =>
      issueLines(issue, String(index + 1).padStart(numberWidth), issueDocsUrl(issue, result), colors),
    ),
  ];
};

const screenshotHintLines = (groups: IIssueGroup[], colors: TColors): string[] =>
  groups.some((group) => group.page?.screenshot) ? [colors.dim(STYLISH_SCREENSHOT_HINT), ''] : [];

export const renderStylish = (result: ILintResult, cwd: string, color: boolean): string => {
  const colors = createColors(color);
  const groups = nonEmptyGroups(groupIssues(result, cwd));

  const lines = [
    ...groups.flatMap((group) => groupLines(group, result, colors)),
    ...screenshotHintLines(groups, colors),
    ...noticeLines(result, colors),
    summaryLine(result, colors),
  ];

  return `${lines.join('\n')}\n`;
};

export const stylish = defineFormatter({
  id: 'stylish',
  format: (result, ctx) => renderStylish(result, ctx.cwd, ctx.color),
});
