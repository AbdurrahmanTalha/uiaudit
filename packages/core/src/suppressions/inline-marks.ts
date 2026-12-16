import { ancestorsAndSelf } from '../engine/snapshot-lookup';
import type { IPageSnapshot, ISuppressionDirective, ISuppressionMark, IUINode } from '../types/index';

const markFrom = (directive: ISuppressionDirective): ISuppressionMark => ({
  rules: directive.rules,
  kind: directive.kind,
  directiveId: directive.id,
  ...(directive.reason ? { reason: directive.reason } : {}),
});

const directivesByNode = (page: IPageSnapshot): Map<string, ISuppressionDirective[]> => {
  const byNode = new Map<string, ISuppressionDirective[]>();

  for (const directive of page.suppressions) {
    if (!directive.nodeId) {
      continue;
    }

    byNode.set(directive.nodeId, [...(byNode.get(directive.nodeId) ?? []), directive]);
  }

  return byNode;
};

const derivedMarks = (
  page: IPageSnapshot,
  node: IUINode,
  byNode: Map<string, ISuppressionDirective[]>,
): ISuppressionMark[] =>
  ancestorsAndSelf(page, node).flatMap((ancestor) =>
    (byNode.get(ancestor.id) ?? [])
      .filter((directive) => directive.kind === 'subtree' || ancestor === node)
      .map(markFrom),
  );

const uniqueByDirective = (marks: ISuppressionMark[]): ISuppressionMark[] => {
  const seen = new Map<string, ISuppressionMark>();

  for (const mark of marks) {
    if (!seen.has(mark.directiveId)) {
      seen.set(mark.directiveId, mark);
    }
  }

  return [...seen.values()];
};

const cache = new WeakMap<IPageSnapshot, Map<string, ISuppressionMark[]>>();

const buildMarks = (page: IPageSnapshot): Map<string, ISuppressionMark[]> => {
  const byNode = directivesByNode(page);
  const marks = new Map<string, ISuppressionMark[]>();

  for (const node of page.nodes) {
    const combined = uniqueByDirective([...(node.suppressed ?? []), ...derivedMarks(page, node, byNode)]);

    if (combined.length > 0) {
      marks.set(node.id, combined);
    }
  }

  return marks;
};

export const suppressionMarksFor = (page: IPageSnapshot, nodeId: string): ISuppressionMark[] => {
  const existing = cache.get(page) ?? buildMarks(page);

  cache.set(page, existing);

  return existing.get(nodeId) ?? [];
};
