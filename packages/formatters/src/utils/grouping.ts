import type { IIssue, ILintResult } from '@uiaudit/core';
import { SEVERITY_RANK, SITE_GROUP_LABEL } from '../constants/index';
import type { IIssueGroup } from '../types/index';
import { findPage, isSiteIssue, issuePageLabel, pageLabel } from './location';

export const sortBySeverity = (issues: IIssue[]): IIssue[] =>
  [...issues].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);

export const issuesOnPage = (issues: IIssue[], pageId: string): IIssue[] =>
  issues.filter((issue) => issue.location.pageId === pageId);

const sitePageCount = (result: ILintResult, siteIssues: IIssue[]): number => {
  const referenced = new Set(siteIssues.flatMap((issue) => issue.location.pages));

  return Math.max(result.summary.pages, result.pages.length, referenced.size);
};

const knownPageGroups = (result: ILintResult, cwd: string): IIssueGroup[] =>
  result.pages.map((page) => ({
    kind: 'page' as const,
    label: pageLabel(page, cwd),
    page,
    issues: sortBySeverity(
      issuesOnPage(
        result.issues.filter((issue) => !isSiteIssue(issue)),
        page.pageId,
      ),
    ),
  }));

const orphanPageGroups = (result: ILintResult, cwd: string): IIssueGroup[] => {
  const orphans = result.issues.filter((issue) => !isSiteIssue(issue) && !findPage(result, issue.location.pageId));
  const byLabel = new Map<string, IIssue[]>();

  for (const issue of orphans) {
    const label = issuePageLabel(issue, result, cwd);

    byLabel.set(label, [...(byLabel.get(label) ?? []), issue]);
  }

  return [...byLabel].map(([label, issues]) => ({
    kind: 'page' as const,
    label,
    page: null,
    issues: sortBySeverity(issues),
  }));
};

const siteGroup = (result: ILintResult): IIssueGroup => {
  const issues = result.issues.filter(isSiteIssue);

  return {
    kind: 'site',
    label: `${SITE_GROUP_LABEL} (${sitePageCount(result, issues)} pages)`,
    page: null,
    issues: sortBySeverity(issues),
  };
};

export const groupIssues = (result: ILintResult, cwd: string): IIssueGroup[] => [
  ...knownPageGroups(result, cwd),
  ...orphanPageGroups(result, cwd),
  siteGroup(result),
];

export const nonEmptyGroups = (groups: IIssueGroup[]): IIssueGroup[] =>
  groups.filter((group) => group.issues.length > 0);
