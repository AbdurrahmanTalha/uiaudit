import { SITE_PAGE_ID } from '../constants/index.js';
import type { IGroundTruthLabel, IObservedIssue } from '../types/index.js';

const pageMatches = (label: IGroundTruthLabel, issue: IObservedIssue): boolean =>
  label.pageId === SITE_PAGE_ID || issue.pages.length === 0 || issue.pages.includes(label.pageId);

export const issueMatchesLabel = (issue: IObservedIssue, label: IGroundTruthLabel): boolean =>
  label.ruleIds.includes(issue.ruleId) && pageMatches(label, issue);

export const matchIssues = (labels: IGroundTruthLabel[], issues: IObservedIssue[]) => {
  const matchedIssues = issues.filter((issue) => labels.some((label) => issueMatchesLabel(issue, label)));
  const falsePositives = issues.filter((issue) => !matchedIssues.includes(issue));
  const matchedLabels = labels.filter((label) => issues.some((issue) => issueMatchesLabel(issue, label)));
  const missedLabels = labels.filter((label) => !matchedLabels.includes(label));
  return { matchedIssues, falsePositives, matchedLabels, missedLabels };
};
