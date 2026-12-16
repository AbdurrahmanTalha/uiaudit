import { ancestorsAndSelf } from '../engine/snapshot-lookup';
import type { IAuditSession, IIgnoreConfig, IIssue, IPageSnapshot, IUINode } from '../types/index';
import { matchesPagePatterns, parseSelectorList, ruleMatchesAny, selectorMatches } from '../utils/index';
import { issueAnchorNodes, issueSnapshot } from './issue-anchors';

const nodeMatchesSelector = (node: IUINode, selector: string): boolean => {
  const parsed = parseSelectorList(selector);

  if (!parsed) {
    return node.selector === selector;
  }

  return parsed.some((simple) => selectorMatches(simple, { tag: node.tag, attrs: node.attrs }));
};

const selectorApplies = (entry: IIgnoreConfig, page: IPageSnapshot | undefined, nodes: IUINode[]): boolean => {
  if (!entry.selector) {
    return true;
  }

  if (!page) {
    return false;
  }

  const selector = entry.selector;

  return nodes.some((node) => ancestorsAndSelf(page, node).some((ancestor) => nodeMatchesSelector(ancestor, selector)));
};

const pagesApply = (entry: IIgnoreConfig, issue: IIssue): boolean => {
  if (!entry.pages || entry.pages.length === 0) {
    return true;
  }

  const pageId = issue.location.pageId;

  return pageId !== null && matchesPagePatterns(entry.pages, pageId, issue.location.url ?? '');
};

const entryApplies = (
  entry: IIgnoreConfig,
  issue: IIssue,
  page: IPageSnapshot | undefined,
  nodes: IUINode[],
): boolean =>
  ruleMatchesAny(entry.rules ?? [], issue.ruleId) && pagesApply(entry, issue) && selectorApplies(entry, page, nodes);

export const isIgnoredByConfig = (session: IAuditSession, ignore: readonly IIgnoreConfig[], issue: IIssue): boolean => {
  if (ignore.length === 0) {
    return false;
  }

  const page = issueSnapshot(session, issue);
  const nodes = issueAnchorNodes(session, issue, page);

  return ignore.some((entry) => entryApplies(entry, issue, page, nodes));
};
