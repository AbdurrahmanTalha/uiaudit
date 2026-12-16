import { defineFormatter, type IIssue, type ILintResult } from '@uiaudit/core';
import { GITHUB_COMMAND_BY_SEVERITY } from '../constants/index';
import { escapeGithubData, escapeGithubProperty, issueFile, issuePageLabel } from '../utils/index';

const annotationProperties = (issue: IIssue, result: ILintResult, cwd: string): string => {
  const file = issueFile(issue, result, cwd);

  const properties = [
    file ? `file=${escapeGithubProperty(file)}` : null,
    `title=${escapeGithubProperty(issue.ruleId)}`,
  ];

  return properties.filter((property): property is string => property !== null).join(',');
};

const annotationMessage = (issue: IIssue, result: ILintResult, cwd: string): string => {
  const where = issueFile(issue, result, cwd) ? issue.location.viewport : issuePageLabel(issue, result, cwd);
  const rewrite = issue.rewrite ? ` Suggested: "${issue.rewrite.after}"` : '';
  const fix = issue.fix ? ` Fix: ${issue.fix.text}` : '';
  const location = where ? ` [${where}]` : '';

  return escapeGithubData(`${issue.message}${rewrite}${fix}${location}`);
};

export const githubAnnotation = (issue: IIssue, result: ILintResult, cwd: string): string =>
  `::${GITHUB_COMMAND_BY_SEVERITY[issue.severity]} ${annotationProperties(issue, result, cwd)}::${annotationMessage(issue, result, cwd)}`;

export const github = defineFormatter({
  id: 'github',
  format: (result, ctx) => result.issues.map((issue) => githubAnnotation(issue, result, ctx.cwd)).join('\n'),
});
