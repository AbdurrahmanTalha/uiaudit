import type { IIssue } from '../types/index';
import { compareSeverity } from '../utils/index';

const compareText = (a: string, b: string): number => {
  if (a === b) {
    return 0;
  }

  return a < b ? -1 : 1;
};

const firstBox = (issue: IIssue) =>
  issue.location.boxes[0] ?? { x: Number.POSITIVE_INFINITY, y: Number.POSITIVE_INFINITY, w: 0, h: 0 };

const comparePosition = (a: IIssue, b: IIssue): number => {
  const boxA = firstBox(a);
  const boxB = firstBox(b);

  if (boxA.y !== boxB.y) {
    return boxA.y < boxB.y ? -1 : 1;
  }

  if (boxA.x !== boxB.x) {
    return boxA.x < boxB.x ? -1 : 1;
  }

  return 0;
};

const compareIssues =
  (pageOrder: Map<string, number>) =>
  (a: IIssue, b: IIssue): number => {
    const rankOf = (issue: IIssue): number => pageOrder.get(issue.location.pageId ?? '') ?? Number.MAX_SAFE_INTEGER;

    return (
      compareSeverity(a.severity, b.severity) ||
      rankOf(a) - rankOf(b) ||
      compareText(a.location.pageId ?? '', b.location.pageId ?? '') ||
      compareText(a.location.viewport ?? '', b.location.viewport ?? '') ||
      comparePosition(a, b) ||
      compareText(a.ruleId, b.ruleId) ||
      compareText(a.fingerprint, b.fingerprint)
    );
  };

export const sortIssues = (issues: readonly IIssue[], pageIds: readonly string[] = []): IIssue[] => {
  const pageOrder = new Map(pageIds.map((pageId, index) => [pageId, index]));

  return [...issues].sort(compareIssues(pageOrder));
};
