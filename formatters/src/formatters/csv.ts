import { defineFormatter, type IIssue, type ILintResult } from '@uiaudit/core';
import { CSV_COLUMNS, CSV_LINE_BREAK, SITE_PAGE_LABEL } from '../constants/index.js';
import type { TCsvRow } from '../types/index.js';
import { escapeCsvCell, issueTarget } from '../utils/index.js';

const dataText = (issue: IIssue, key: string): string | null => {
  const value = issue.data?.[key];
  return typeof value === 'string' || typeof value === 'number' ? String(value) : null;
};

const firstText = (...values: (string | null | undefined)[]): string =>
  values.find((value): value is string => typeof value === 'string' && value.length > 0) ?? '';

const csvRow = (issue: IIssue, result: ILintResult, cwd: string): TCsvRow => [
  issueTarget(issue, result, cwd) ?? SITE_PAGE_LABEL,
  firstText(dataText(issue, 'role')),
  firstText(issue.rewrite?.before, dataText(issue, 'original'), dataText(issue, 'text')),
  firstText(issue.rewrite?.after, dataText(issue, 'suggested'), issue.fix?.text),
  firstText(dataText(issue, 'criterion'), String(issue.category)),
  firstText(dataText(issue, 'reason'), issue.why, issue.message),
  issue.ruleId,
  issue.severity,
  issue.message,
];

const rewritesFirst = (issues: IIssue[]): IIssue[] => [
  ...issues.filter((issue) => issue.rewrite),
  ...issues.filter((issue) => !issue.rewrite),
];

export const toCsvLine = (row: TCsvRow): string => row.map(escapeCsvCell).join(',');

export const renderCsv = (result: ILintResult, cwd: string): string => {
  const rows = rewritesFirst(result.issues).map((issue) => csvRow(issue, result, cwd));
  return [[...CSV_COLUMNS], ...rows].map(toCsvLine).join(CSV_LINE_BREAK) + CSV_LINE_BREAK;
};

export const csv = defineFormatter({
  id: 'csv',
  format: (result, ctx) => renderCsv(result, ctx.cwd),
});
