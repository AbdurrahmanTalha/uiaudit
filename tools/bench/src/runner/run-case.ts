import { lintTargets } from '@uiaudit/cli';
import type { IIssue } from '@uiaudit/core';
import { PAGE_IDS } from '../constants/index';
import type { IObservedIssue } from '../types/index';

const issuePages = (issue: IIssue): string[] => {
  const pages = new Set(issue.location.pages);

  if (issue.location.pageId) {
    pages.add(issue.location.pageId);
  }

  return [...pages];
};

const toObserved = (issue: IIssue): IObservedIssue => ({
  ruleId: issue.ruleId,
  category: String(issue.category),
  pages: issuePages(issue),
  message: issue.message,
});

export const lintCaseDirectory = async (directory: string): Promise<IObservedIssue[]> => {
  const run = await lintTargets({
    cwd: directory,
    targets: PAGE_IDS.map((pageId) => `${pageId}.html`),
    baselinePath: false,
  });

  return run.result.issues.map(toObserved);
};
