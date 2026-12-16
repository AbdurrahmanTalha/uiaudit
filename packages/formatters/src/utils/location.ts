import type { IIssue, ILintResult, ILintResultPage } from '@uiaudit/core';
import { relativeToCwd } from './paths';

export const findPage = (result: ILintResult, pageId: string | null): ILintResultPage | null =>
  pageId === null ? null : (result.pages.find((page) => page.pageId === pageId) ?? null);

export const isSiteIssue = (issue: IIssue): boolean =>
  issue.location.pageId === null || issue.location.pages.length > 1;

export const issueFile = (issue: IIssue, result: ILintResult, cwd: string): string | null => {
  const file = issue.location.file ?? findPage(result, issue.location.pageId)?.file;

  return file ? relativeToCwd(file, cwd) : null;
};

export const issueUrl = (issue: IIssue, result: ILintResult): string | null =>
  issue.location.url ?? findPage(result, issue.location.pageId)?.url ?? null;

export const issueTarget = (issue: IIssue, result: ILintResult, cwd: string): string | null =>
  issueFile(issue, result, cwd) ?? issueUrl(issue, result);

export const pageTarget = (page: ILintResultPage, cwd: string): string =>
  page.file ? relativeToCwd(page.file, cwd) : page.url;

export const pageLabel = (page: ILintResultPage, cwd: string): string => `${pageTarget(page, cwd)} (${page.viewport})`;

export const issuePageLabel = (issue: IIssue, result: ILintResult, cwd: string): string => {
  const page = findPage(result, issue.location.pageId);

  if (page) {
    return pageLabel(page, cwd);
  }

  const target = issueTarget(issue, result, cwd);

  if (!target) {
    return `site (${issue.location.pages.length} pages)`;
  }

  return issue.location.viewport ? `${target} (${issue.location.viewport})` : target;
};
