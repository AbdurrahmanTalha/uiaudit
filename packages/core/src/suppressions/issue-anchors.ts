import { pageNodeIndex } from '../engine/snapshot-lookup';
import type { IAuditSession, IIssue, IPageSnapshot, IUINode } from '../types/index';

export const issueSnapshot = (session: IAuditSession, issue: IIssue): IPageSnapshot | undefined => {
  const { pageId, viewport } = issue.location;

  if (pageId === null) {
    return undefined;
  }

  return session.page(pageId, viewport ?? undefined) ?? session.page(pageId);
};

const textNodeIds = (session: IAuditSession, issue: IIssue): string[] =>
  issue.location.textIds.map((id) => session.text(id)?.nodeId).filter((id): id is string => id !== undefined);

export const issueAnchorNodes = (session: IAuditSession, issue: IIssue, page: IPageSnapshot | undefined): IUINode[] => {
  if (!page) {
    return [];
  }

  const index = pageNodeIndex(page);
  const ids = [...new Set([...issue.location.nodeIds, ...textNodeIds(session, issue)])];

  return ids.map((id) => index.get(id)).filter((node): node is IUINode => node !== undefined);
};
