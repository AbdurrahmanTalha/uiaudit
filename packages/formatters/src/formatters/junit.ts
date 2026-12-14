import { defineFormatter, type IIssue, type ILintResult } from '@uiaudit/core';
import type { IIssueGroup } from '../types/index';
import { escapeXml, groupIssues, issueDetail, issuePageLabel } from '../utils/index';

const attributes = (values: Record<string, string | number>): string =>
  Object.entries(values)
    .map(([key, value]) => `${key}="${escapeXml(String(value))}"`)
    .join(' ');

const ruleIds = (result: ILintResult): string[] => [
  ...new Set([...result.rules.map((rule) => rule.id), ...result.issues.map((issue) => issue.ruleId)]),
];

const issueReport = (issue: IIssue, result: ILintResult, cwd: string): string => {
  const detail = issueDetail(issue);
  const lines = [`[${issue.severity}] ${issue.message}`, `  at ${issuePageLabel(issue, result, cwd)}`];
  return [...lines, ...(detail ? [`  ${detail}`] : [])].join('\n');
};

const testcase = (group: IIssueGroup, ruleId: string, result: ILintResult, cwd: string): string => {
  const issues = group.issues.filter((issue) => issue.ruleId === ruleId);
  const errors = issues.filter((issue) => issue.severity === 'error');
  const others = issues.filter((issue) => issue.severity !== 'error');
  const head = `    <testcase ${attributes({ classname: group.label, name: ruleId, time: 0 })}`;
  if (issues.length === 0) {
    return `${head} />`;
  }
  const failure = errors.length
    ? [
        `      <failure ${attributes({ message: errors[0]?.message ?? '', type: 'error' })}>${escapeXml(
          errors.map((issue) => issueReport(issue, result, cwd)).join('\n\n'),
        )}</failure>`,
      ]
    : [];
  const output = others.length
    ? [
        `      <system-out>${escapeXml(others.map((issue) => issueReport(issue, result, cwd)).join('\n\n'))}</system-out>`,
      ]
    : [];
  return [`${head}>`, ...failure, ...output, '    </testcase>'].join('\n');
};

const failureCount = (group: IIssueGroup, rules: string[]): number =>
  rules.filter((ruleId) => group.issues.some((issue) => issue.ruleId === ruleId && issue.severity === 'error')).length;

const testsuite = (group: IIssueGroup, rules: string[], result: ILintResult, cwd: string): string => {
  const head = `  <testsuite ${attributes({
    name: group.label,
    tests: rules.length,
    failures: failureCount(group, rules),
    errors: 0,
    skipped: 0,
    time: 0,
  })}>`;
  return [head, ...rules.map((ruleId) => testcase(group, ruleId, result, cwd)), '  </testsuite>'].join('\n');
};

const reportedGroups = (result: ILintResult, cwd: string): IIssueGroup[] =>
  groupIssues(result, cwd).filter((group) => group.kind === 'page' || group.issues.length > 0);

export const renderJunit = (result: ILintResult, cwd: string): string => {
  const rules = ruleIds(result);
  const groups = reportedGroups(result, cwd);
  const failures = groups.reduce((total, group) => total + failureCount(group, rules), 0);
  const root = `<testsuites ${attributes({
    name: result.tool.name,
    tests: rules.length * groups.length,
    failures,
    errors: 0,
    time: (result.summary.durationMs / 1000).toFixed(3),
  })}>`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    root,
    ...groups.map((group) => testsuite(group, rules, result, cwd)),
    '</testsuites>',
    '',
  ].join('\n');
};

export const junit = defineFormatter({
  id: 'junit',
  format: (result, ctx) => renderJunit(result, ctx.cwd),
});
